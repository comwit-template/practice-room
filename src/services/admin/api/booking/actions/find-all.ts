'use server'

import { z } from 'zod'
import { bookingStatus } from '@/lib/studio'
import { createAction } from '@/lib/utils'
import { requireAdmin } from '@/server/auth'
import { bookingRepository } from '@/server/repository'
import { pageRequest, presentAdminBookings, studioAction } from '@/server/studio'
import type { AdminBookingAPI } from '../types'

const filterSchema = z.object({ status: bookingStatus.nullable(), search: z.string().max(40) })

const _findAll: AdminBookingAPI['findAll'] = (filter, pageable) =>
  studioAction(async () => {
    await requireAdmin()
    const { status, search } = filterSchema.parse(filter)
    const page = await bookingRepository.findAll({ status: status ?? undefined, search }, pageRequest.parse(pageable))
    return { ...page, items: await presentAdminBookings(page.items) }
  })

export const findAll = createAction(_findAll)
