import { addDays, addMonths, monthDays, monthOf, weekday, type Day } from './day'
import { ratesOn, type Rate } from './rates'
import type { Minute, Now, Span } from './time'

/**
 * 시간으로 받는 예약의 규칙. 화면, 견본, 서버가 모두 이 파일로 판단한다.
 *
 *   여는 시간 = 자원이 여는 시간 ∩ 가게가 여는 시간 − 점심시간 − 쉬는 날
 *   차지하는 시간 = 준비 시간 + 쓰는 시간 + 정리 시간
 *   고를 수 있는 시각 = 여는 시간 안에서 끝나고, 차지하는 시간이 앞뒤 예약과 겹치지 않는 시작 시각
 */
export type WeekHour = { open: boolean; opensAt: Minute; closesAt: Minute; lunch?: boolean }
export type OpeningHours = {
  /** 일요일부터 토요일까지 일곱 줄 */
  week: WeekHour[]
  /** 점심에 닫는 가게만 둔다. week 의 lunch 가 켜진 요일에만 뺀다. */
  lunch?: { from: Minute; to: Minute }
  /** 'MM-DD' 는 해마다, 'YYYY-MM-DD' 는 그날만 쉰다. */
  closures: { day: string; name: string }[]
}
export type TimeRule = {
  /** 시각을 몇 분마다 보여 줄지 */
  step: number
  /** 시작하기 전에 비워 두고 준비하는 시간 */
  before: number
  /** 끝난 뒤에 비워 두고 정리하는 시간. 이어지는 두 예약 사이는 before + after 만큼 빈다. */
  after: number
  /** 지금부터 적어도 몇 분 뒤부터 받을지 */
  lead: number
  /** 몇 달 뒤까지 받을지 */
  months: number
}
/** 자원 하나의 하루. windows 는 여는 시간, busy 는 준비와 정리까지 넣어 이미 찬 시간. 누가 예약했는지는 담지 않는다. */
export type DaySheet = { day: Day; windows: Span[]; busy: Span[] }

const cross = (all: Span[], [from, to]: Span): Span[] =>
  all.flatMap(([a, b]) => (Math.max(a, from) < Math.min(b, to) ? [[Math.max(a, from), Math.min(b, to)] as Span] : []))
const without = (all: Span[], [from, to]: Span): Span[] => [...cross(all, [0, from]), ...cross(all, [to, 1440])].sort(([a], [b]) => a - b)
const overlaps = ([a, b]: Span, [c, d]: Span) => a < d && c < b

/** 그날 쉬는 까닭. 쉬지 않으면 null */
export const closureOn = ({ closures }: Pick<OpeningHours, 'closures'>, day: Day): string | null =>
  closures.find((closure) => closure.day === day || closure.day === day.slice(5))?.name ?? null

/** 가게가 여는 시간. 점심시간이 있으면 둘로 나뉜다. */
export function openSpans(hours: OpeningHours, day: Day): Span[] {
  const { open, opensAt, closesAt, lunch } = hours.week[weekday(day)]
  if (!open || closureOn(hours, day) !== null) return []
  const whole: Span[] = [[opensAt, closesAt]]
  return lunch && hours.lunch ? without(whole, [hours.lunch.from, hours.lunch.to]) : whole
}

/** 자원 하나가 그날 여는 시간 */
export function workSpans(hours: OpeningHours, rates: Rate[], day: Day): Span[] {
  const open = openSpans(hours, day)
  return ratesOn(rates, day)
    .filter((rate) => rate.open)
    .flatMap((rate) => cross(open, [rate.opensAt, rate.closesAt]))
    .sort(([a], [b]) => a - b)
}

/** 10분 칸을 이어진 시간으로 묶는다. [600, 610, 620, 700] → [[600, 630], [700, 710]] */
export function joinSlots(slots: Minute[], size = 10): Span[] {
  const spans: Span[] = []
  for (const slot of [...slots].sort((a, b) => a - b)) {
    const last = spans.at(-1)
    if (last && last[1] >= slot) last[1] = Math.max(last[1], slot + size)
    else spans.push([slot, slot + size])
  }
  return spans
}

/**
 * 예약 하나가 차지하는 시간. 앞의 준비와 뒤의 정리를 넣는다.
 * 하루를 넘는 만큼은 자른다. 자정을 넘겨 이어 여는 곳이면 자정 앞뒤의 정리는 여는 시간으로 비워 둔다.
 */
export const occupiedSpan = (start: Minute, minutes: number, { before, after }: Pick<TimeRule, 'before' | 'after'>): Span => [
  Math.max(0, start - before),
  Math.min(1440, start + minutes + after),
]

/**
 * 그날 고를 수 있는 시작 시각. minutes 는 쓰는 시간이다.
 * 쓰는 시간은 여는 시간 안에 다 들어가야 한다. 준비와 정리는 문 열기 전이나 닫은 뒤로 넘어가도 된다.
 */
export function startsOn(sheet: DaySheet, minutes: number, rule: TimeRule, now: Now): Minute[] {
  if (sheet.day < now.day) return []
  const earliest = sheet.day === now.day ? now.minute + rule.lead : 0
  return sheet.windows.flatMap(([from, to]) => {
    const starts: Minute[] = []
    for (let start = from; start + minutes <= to; start += rule.step)
      if (start >= earliest && !sheet.busy.some((span) => overlaps(span, occupiedSpan(start, minutes, rule)))) starts.push(start)
    return starts
  })
}

/** 이 시각에 시작하면 몇 분까지 쓸 수 있는지. 다음 예약이나 닫는 시각에서 멈춘다. 시작할 수 없으면 0. */
export function longestFrom(sheet: DaySheet, start: Minute, rule: TimeRule): number {
  const window = sheet.windows.find(([from, to]) => from <= start && start < to)
  if (!window || sheet.busy.some(([from, to]) => from < start && start - rule.before < to)) return 0
  const next = Math.min(...sheet.busy.filter(([from]) => from >= start).map(([from]) => from - rule.after), window[1])
  return Math.max(0, next - start)
}

/** 이 시각에 시작할 수 없으면 까닭을, 있으면 null 을 준다. 서버가 저장하기 전에 본다. */
export function startProblem(sheet: DaySheet | undefined, start: Minute, minutes: number, rule: TimeRule, now: Now): string | null {
  if (!sheet) return '아직 예약을 받지 않는 날이에요.'
  if (sheet.day < now.day || (sheet.day === now.day && start < now.minute + rule.lead)) return '이미 지났거나 너무 가까운 시각이에요. 조금 뒤의 시각을 골라 주세요.'
  if (!sheet.windows.length) return '쉬는 날이에요. 다른 날을 골라 주세요.'
  const window = sheet.windows.find(([from, to]) => from <= start && start < to)
  if (!window || start + minutes > window[1]) return '여는 시간에 맞지 않는 시각이에요. 다시 골라 주세요.'
  if ((start - window[0]) % rule.step) return '시각을 다시 골라 주세요.'
  return startsOn(sheet, minutes, rule, now).includes(start) ? null : '방금 찬 시각이에요. 다른 시각을 골라 주세요.'
}

/** 예약을 받는 마지막 날의 다음 날. 오늘이 24일이고 두 달이면 두 달 뒤 25일. */
export function bookableUntil(today: Day, months: number): Day {
  const days = monthDays(addMonths(monthOf(today), months))
  return addDays(days[Math.min(Number(today.slice(8)), days.length) - 1], 1)
}
