'use server'

import { z } from 'zod'
import { momentOf } from '@/lib/booking'
import { ActionError, createAction } from '@/lib/utils'
import { requireAdmin } from '@/server/auth'
import { studioAction, dayList, recordId } from '@/server/studio'
import { slotRepository } from '@/server/repository'
import type { AdminCalendarAPI } from '../types'

const minute = z.number().int().min(0).max(1440).multipleOf(10, '시각은 10분 단위로 골라 주세요.')
const blockSchema = z
  .object({
    roomId: recordId,
    days: dayList,
    from: minute,
    to: minute,
    reason: z.string().trim().max(60, '까닭은 60자까지 쓸 수 있어요.'),
  })
  .refine(({ from, to }) => from < to, '끝나는 시각을 시작보다 뒤로 골라 주세요.')

const _block: AdminCalendarAPI['block'] = (input) =>
  studioAction(async () => {
    await requireAdmin()
    const { roomId, days, from, to, reason } = blockSchema.parse(input)
    const ranges = [...new Set(days)].map((day) => ({ startsAt: momentOf(day, from), endsAt: momentOf(day, to) }))
    if (!(await slotRepository.block(roomId, 'time', ranges, reason)))
      throw new ActionError('그 시간에 예약이 있거나 이미 막았어요. 비어 있는 시간만 막을 수 있어요.')
  })

export const block = createAction(_block)
