import { weekday, type Day } from './day'

/**
 * 자원의 가격과 운영 시간. day 가 '0'(일)~'6'(토)이면 요일마다, 날짜면 그날만의 값이다.
 * 날짜로 정한 것이 요일보다 먼저다. opensAt·closesAt 은 그날 0시부터 센 분이고,
 * 하루에 두 번 나누어 열면(오전만, 저녁만) 같은 day 로 줄을 둘 둔다.
 */
export type Rate = { day: string; open: boolean; price: number; opensAt: number; closesAt: number }

/** 그날 쓰는 줄. 날짜로 정한 줄이 하나라도 있으면 요일의 줄은 보지 않는다. */
export function ratesOn(rates: Rate[], day: Day): Rate[] {
  const own = rates.filter((rate) => rate.day === day)
  return own.length ? own : rates.filter((rate) => rate.day === String(weekday(day)))
}
