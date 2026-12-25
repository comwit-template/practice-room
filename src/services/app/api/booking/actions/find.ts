'use server'

import { formatPhone } from '@/lib/booking'
import { readCode } from '@/lib/studio'
import { createAction } from '@/lib/utils'
import { bookingRepository } from '@/server/repository'
import { presentBooking, studioAction } from '@/server/studio'
import type { BookingAPI } from '../types'

const _find: BookingAPI['find'] = (code, phone) =>
  studioAction(async () => (await bookingRepository.findByCode(readCode(String(code)), formatPhone(String(phone)))).map(presentBooking))

export const find = createAction(_find)
