'use server'

import { z } from 'zod'
import { formatPhone, kstNow } from '@/lib/booking'
import { canCancel, readCode, WEEKS } from '@/lib/studio'
import { ActionError, createAction } from '@/lib/utils'
import { bookingRepository } from '@/server/repository'
import { presentBooking, recordId, studioAction } from '@/server/studio'
import type { BookingAPI } from '../types'

const _cancel: BookingAPI['cancel'] = (code, phone, ids) =>
  studioAction(async () => {
    const picked = z.array(recordId).min(1, '취소할 주를 골라 주세요.').max(WEEKS).parse(ids)
    const find = () => bookingRepository.findByCode(readCode(String(code)), formatPhone(String(phone)))
    const rows = (await find()).filter(({ id }) => picked.includes(id))
    if (!rows.length) throw new ActionError('예약을 찾지 못했어요.')
    const now = kstNow()
    if (!rows.every((row) => canCancel(presentBooking(row), now))) throw new ActionError('이미 지났거나 취소한 주가 있어요. 화면을 새로 열어 주세요.')
    for (const row of rows)
      if (!(await bookingRepository.setStatus(row, 'time', 'cancelled'))) throw new ActionError('그 사이 상태가 바뀌었어요. 화면을 새로 열어 주세요.')
    return (await find()).map(presentBooking)
  })

export const cancel = createAction(_cancel)
