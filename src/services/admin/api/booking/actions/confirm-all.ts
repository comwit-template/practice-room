'use server'

import { z } from 'zod'
import { ActionError, createAction } from '@/lib/utils'
import { requireAdmin } from '@/server/auth'
import { bookingRepository } from '@/server/repository'
import { studioAction } from '@/server/studio'
import type { AdminBookingAPI } from '../types'

const _confirmAll: AdminBookingAPI['confirmAll'] = (code) =>
  studioAction(async () => {
    await requireAdmin()
    const wanted = z.string().min(1).max(20).parse(code)
    const rows = ((await bookingRepository.findSeries([wanted])).get(wanted) ?? []).filter(({ status }) => status === 'requested')
    if (!rows.length) throw new ActionError('확정할 신청이 없어요. 목록을 새로 열어 주세요.')
    for (const row of rows) await bookingRepository.setStatus(row, 'time', 'confirmed')
  })

export const confirmAll = createAction(_confirmAll)
