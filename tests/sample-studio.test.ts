import { existsSync, readFileSync } from 'node:fs'
import { describe, expect, it, vi } from 'vitest'
import { sampleFiles } from '../scripts/seed/studio'
import { addDays, kstNow } from '@/lib/booking'
import {
  bookable, fillTaken, planSeries, questionSchema, quoteSeries, rentLengths, roomSchema, seriesStarts, sheetOf, studioSchema, swapsFor, type BookingInput, type SeriesBase, type Spot,
} from '@/lib/studio'
import { sampleBooking, sampleCalendar, sampleStudioApi, sampleData } from '@/lib/sample-studio'
import { SETUP_PROMPT } from '@/lib/setup-prompt'

const { studio, rooms, questions } = sampleData
/** 한 해 동안 며칠 간격으로 여러 시각에 열어 본다. */
const openings = Array.from({ length: 53 }, (_, index) => new Date(Date.parse('2026-12-24T00:30:00Z') + index * 7.13 * 86_400_000))
const NIGHT = 19 * 60

describe('견본', () => {
  it('관리자 입력 한도 안에 있다', () => {
    expect(studioSchema.safeParse(studio).error).toBeUndefined()
    for (const { slug, ...room } of rooms) expect(roomSchema.safeParse(room).error, slug).toBeUndefined()
    for (const { id, ...question } of questions) expect(questionSchema.safeParse(question).error, id).toBeUndefined()
  })
  it('쓰는 사진이 모두 있다', () => {
    expect(sampleFiles().filter((file) => !existsSync(`public${file}`))).toEqual([])
  })
  it('사진은 자리의 비율에 맞는다', () => {
    const ratio = ({ width, height }: { width: number; height: number }) => width / height
    expect(ratio(studio.hero.image)).toBeCloseTo(16 / 9, 1)
    expect(ratio(studio.hero.mobileImage)).toBeCloseTo(4 / 5, 1)
    for (const image of [...rooms.flatMap(({ photos }) => photos), ...studio.scenes.map((scene) => scene.image)]) expect(ratio(image), image.url).toBeCloseTo(3 / 2, 1)
    for (const { image } of studio.pieces) expect(ratio(image), image.url).toBe(1)
  })
  it('다녀간 팀, 건수, 후기를 지어내지 않는다', () => {
    expect(JSON.stringify([studio, rooms]).match(/후기|별점|이벤트|무료|최고|최초|유일|1위|보장|\d+건|\d+팀|누적/g)).toBeNull()
  })
  it('손님이 읽는 글에 견본이라는 꼬리표를 붙이지 않는다', () => {
    expect(JSON.stringify([studio, rooms, questions])).not.toContain('견본')
  })
  it('예약은 밤 12시 전에 끝난다', () => {
    for (const { closesAt } of [...studio.hours.week, ...rooms.flatMap(({ week }) => week)]) expect(closesAt).toBeLessThan(1440)
  })
  it('세팅 프롬프트가 어디서나 같은 글이고, 채울 빈칸이 줄마다 하나씩 있다', () => {
    // 인용 표시와 들여쓰기만 떼고 줄까지 비교한다.
    for (const file of ['README.md', 'AGENTS.md'])
      expect(readFileSync(file, 'utf8').replaceAll(/^ *> ?/gm, ''), file).toContain(SETUP_PROMPT)
    expect(SETUP_PROMPT.length).toBeLessThanOrEqual(1000)
    const blanks = SETUP_PROMPT.split('\n').filter((line) => line.endsWith(':')).length
    expect(blanks).toBeGreaterThanOrEqual(5)
    expect(blanks).toBeLessThanOrEqual(8)
  })
})

describe('견본 예약 현황', () => {
  it('언제 열어도, 어느 방과 요일을 골라도 저녁 7시는 여덟 주 가운데 두 주가 차 있고 모두 바꿀 수 있다', async () => {
    const { rooms: views } = await sampleStudioApi.find()
    for (const now of openings) {
      const calendar = sampleCalendar(now)
      for (const room of views)
        for (let weekday = 0; weekday < 7; weekday++) {
          const base: SeriesBase = { room, weekday, start: NIGHT, minutes: 120, people: 2, weeks: 8 }
          const spots = planSeries(studio, views, calendar, base)
          const count = (state: Spot['state'], list = spots) => list.filter((spot) => spot.state === state).length
          const closed = count('closed')
          expect(count('taken') + closed, `${now.toISOString()} ${room.slug} ${weekday}`).toBeGreaterThanOrEqual(2)
          expect(count('taken')).toBeLessThanOrEqual(2)
          expect(closed).toBeLessThanOrEqual(1)
          const after = planSeries(studio, views, calendar, base, fillTaken(studio, views, calendar, base, spots))
          expect(count('taken', after)).toBe(0)
          expect(bookable(after)).toHaveLength(8 - closed)
        }
    }
  })
  it('같은 날은 언제 봐도 같은 모습이다', () => {
    const [early, late] = [sampleCalendar(new Date('2026-12-24T00:00:00Z')), sampleCalendar(new Date('2026-12-30T00:00:00Z'))]
    for (const [id, sheets] of Object.entries(late.rooms))
      for (const sheet of sheets.slice(0, 40)) expect(sheet).toEqual(early.rooms[id].find(({ day }) => day === sheet.day))
  })
  it('여덟째 주까지 예약을 받는 기간 안에 있다', () => {
    for (const now of openings) {
      const { rooms: sheets } = sampleCalendar(now)
      expect(sheets[rooms[0].slug].at(-1)!.day >= addDays(kstNow(now).day, 7 * 8 + 6)).toBe(true)
    }
  })
})

describe('화면에서 고를 수 있는 것은 모두 신청할 수 있다', () => {
  it('첫 화면과 예약 화면이 같은 함수로 자리를 놓는다', () => {
    const read = (file: string) => readFileSync(`src/services/app/${file}`, 'utf8')
    expect(read('_components/use-plan.ts')).toContain('planSeries(')
    for (const file of ['page/home/hero.tsx', 'page/reserve/use-draft.ts']) expect(read(file), file).toContain('usePlan(')
    for (const file of ['page/home/hero.tsx', 'page/reserve/use-draft.ts', 'page/reserve/weeks-step.tsx', '_components/floor-board.tsx']) expect(read(file), file).not.toMatch(/startsOn|planSeries/)
  })
  it('시각마다 센 빈 주가 자리에 놓은 것과 같다', async () => {
    const { rooms: views } = await sampleStudioApi.find()
    const calendar = sampleCalendar(openings[0])
    for (const room of views)
      for (const minutes of rentLengths(studio, room)) {
        const base = { room, weekday: 3, minutes, people: 1, weeks: 8 }
        for (const { start, open } of seriesStarts(studio, calendar, base)) expect(bookable(planSeries(studio, views, calendar, { ...base, start })), `${room.slug} ${start} ${minutes}`).toHaveLength(open)
      }
  })
})

describe('견본 예약', () => {
  const answers = Object.fromEntries(questions.filter(({ required }) => required).map(({ id, options }) => [id, options[0]]))
  async function plan() {
    const { studio: info, rooms: views } = await sampleStudioApi.find()
    const calendar = await sampleBooking.calendar()
    const base: SeriesBase = { room: views[0], weekday: 2, start: NIGHT, minutes: 120, people: 4, weeks: 8 }
    const spots = planSeries(info, views, calendar, base)
    const input = (picked: Spot[]): BookingInput => ({
      weeks: picked.map(({ room, day, start }) => ({ roomId: room.id, day, start })),
      minutes: 120,
      people: 4,
      total: quoteSeries(picked, 120, info.series.discounts).total,
      name: '김결',
      phone: '01000000000',
      memo: '',
      answers,
      agreed: true,
    })
    return { info, views, calendar, base, spots, input }
  }
  it('브라우저 저장이 막혀도 여러 주의 신청, 찾기, 한 주 취소가 이어진다', async () => {
    const { info, views, calendar, base, spots, input } = await plan()
    const [taken] = spots.filter(({ state }) => state === 'taken')
    const [swap] = swapsFor(info, views, calendar, base, taken.day).rooms
    const picked = spots.filter(({ state }) => state !== 'closed').map((spot) => (spot === taken ? { ...spot, ...swap, state: 'moved' as const } : spot)).filter(({ state }) => state !== 'taken')
    const made = await sampleBooking.create(input(picked))
    expect(made).toHaveLength(picked.length)
    expect(new Set(made.map(({ code }) => code)).size).toBe(1)
    expect(made.find(({ day }) => day === taken.day)).toMatchObject({ roomName: swap.room.name, status: 'requested', phone: '010-0000-0000' })
    expect(made.reduce((sum, { total }) => sum + total, 0)).toBe(input(picked).total)
    await expect(sampleBooking.create(input(picked))).rejects.toThrow('예약이 마감됐습니다')
    expect(planSeries(info, views, await sampleBooking.calendar(), base).filter(({ state }) => state === 'open')).toEqual([])
    expect(await sampleBooking.find(made[0].code, '010-0000-0000')).toEqual(made)

    const after = await sampleBooking.cancel(made[0].code, made[0].phone, [made[1].id])
    expect(after.map(({ status }) => status)).toEqual(made.map((_, index) => (index === 1 ? 'cancelled' : 'requested')))
    const again = made[1]
    expect(sheetOf(await sampleBooking.calendar(), views.find(({ id }) => id === again.roomId)!, again.day)!.busy.some(([from, to]) => from < again.start + 120 && again.start < to)).toBe(false)
    await expect(sampleBooking.cancel(made[0].code, made[0].phone, [made[1].id])).rejects.toThrow('이미 지났거나 취소한')
    await sampleBooking.cancel(made[0].code, made[0].phone, after.filter(({ status }) => status === 'requested').map(({ id }) => id))
    expect(await sampleBooking.find(made[0].code, '010-1111-1111')).toEqual([])
  })
  it('최소보다 짧은 시간, 넘치는 인원, 바뀐 총액, 동의하지 않은 신청을 받지 않는다', async () => {
    const { spots, input } = await plan()
    const good = input(bookable(spots))
    await expect(sampleBooking.create({ ...good, minutes: 60 })).rejects.toThrow('부터 빌릴 수')
    await expect(sampleBooking.create({ ...good, people: rooms[0].maxPeople + 1 })).rejects.toThrow('명까지')
    await expect(sampleBooking.create({ ...good, total: 1 })).rejects.toThrow('요금이 변경됐습니다')
    await expect(sampleBooking.create({ ...good, agreed: false as true })).rejects.toThrow('개인정보')
    await expect(sampleBooking.create({ ...good, weeks: [{ ...good.weeks[0], day: addDays(good.weeks[0].day, 210) }] })).rejects.toThrow('아직 예약을')
  })
  it('아무 데도 요청을 보내지 않는다', async () => {
    const fetch = vi.spyOn(globalThis, 'fetch')
    await sampleStudioApi.find()
    await sampleBooking.calendar()
    expect(fetch).not.toHaveBeenCalled()
  })
})
