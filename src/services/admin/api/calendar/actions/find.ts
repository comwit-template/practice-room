'use server'

import { daysBetween, isDay, kstNow } from '@/lib/booking'
import { openRange } from '@/lib/studio'
import { ActionError, createAction } from '@/lib/utils'
import { requireAdmin } from '@/server/auth'
import { studioAction, readStudio, readSheets } from '@/server/studio'
import { resourceRepository } from '@/server/repository'
import type { AdminCalendarAPI, AdminSheet } from '../types'

const _find: AdminCalendarAPI['find'] = (from, to) =>
  studioAction(async () => {
    await requireAdmin()
    if (!isDay(from) || !isDay(to) || daysBetween(from, to) < 1 || daysBetween(from, to) > 45)
      throw new ActionError('날짜를 다시 골라 주세요.')
    const [studio, rooms] = await Promise.all([readStudio(), resourceRepository.findAll()])
    const sheets = await readSheets(studio, rooms.map(({ id }) => id), from, to)
    return {
      now: kstNow(),
      ...openRange(studio),
      rooms: rooms.map(({ id, name, active }) => ({ id, name, active, days: sheets.get(id)! as AdminSheet[] })),
    }
  })

export const find = createAction(_find)
