'use server'

import { addDays, dayOf, momentOf, occupiedSpan } from '@/lib/booking'
import { bookingCode, bookingSchema, checkBooking, readAnswers, takenMessage } from '@/lib/studio'
import { ActionError, createAction } from '@/lib/utils'
import { bookableRange, presentBooking, presentRoom, readSheets, readStudio, studioAction } from '@/server/studio'
import { bookingRepository, questionRepository, resourceRepository } from '@/server/repository'
import type { BookingAPI } from '../types'

const HOUR = 60 * 60 * 1000
/** 한 번호로 한 시간에 받을 신청과, 홈페이지 전체가 한 시간에 받을 신청. 여덟 주를 이어도 한 번으로 센다. */
const PER_PHONE = 5
const PER_SITE = 60

const _create: BookingAPI['create'] = (request) =>
  studioAction(async () => {
    const parsed = bookingSchema.parse(request)
    const { weeks, minutes, people, total: _total, agreed: _agreed, answers, ...person } = parsed
    const [studio, resources, questions] = await Promise.all([readStudio(), resourceRepository.findAll({ active: true }), questionRepository.findAll()])
    const rates = await resourceRepository.findRates(resources.map(({ id }) => id))
    const rooms = resources.filter(({ unit }) => unit === 'time').map((row) => presentRoom(row, rates.get(row.id)!))

    const { now, until } = bookableRange(studio)
    const days = weeks.map(({ day }) => day).filter((day) => day >= now.day && day < until).sort()
    const picked = [...new Set(weeks.map(({ roomId }) => roomId))].filter((id) => rooms.some((room) => room.id === id))
    const sheets = days.length ? await readSheets(studio, picked, days[0], addDays(days.at(-1)!, 1)) : null
    const checked = checkBooking({ studio, rooms, now, sheetOn: (id, day) => sheets?.get(id)?.find((sheet) => sheet.day === day) }, parsed)
    if ('error' in checked) throw new ActionError(checked.error)
    const read = readAnswers(questions, answers)
    if ('error' in read) throw new ActionError(read.error)

    const since = new Date(Date.now() - HOUR)
    const [samePhone, all] = await Promise.all([bookingRepository.countSince(since, person.phone), bookingRepository.countSince(since)])
    if (samePhone >= PER_PHONE || all >= PER_SITE) throw new ActionError('지금은 신청을 더 받을 수 없어요. 전화로 문의해 주세요.')

    // 위에서 비었는지 본 것은 안내를 위해서다. 겹침은 여기서 표의 기본 키가 막고, 한 주라도 막히면 모든 주를 되돌린다.
    const code = bookingCode()
    const { taken } = await bookingRepository.create(
      'time',
      checked.weeks.map(({ room, day, start, quote }) => {
        const [from, to] = occupiedSpan(start, minutes, studio.booking)
        return {
          ...person,
          code,
          resourceId: room.id,
          startsAt: momentOf(day, start),
          endsAt: momentOf(day, start + minutes),
          beforeMinutes: start - from,
          afterMinutes: to - (start + minutes),
          people,
          answers: JSON.stringify(read.answers),
          lines: JSON.stringify(quote.lines),
          total: quote.total,
        }
      }),
    )
    if (taken.length) throw new ActionError(takenMessage(taken.map(dayOf)))
    return (await bookingRepository.findByCode(code, person.phone)).map(presentBooking)
  })

export const create = createAction(_create)
