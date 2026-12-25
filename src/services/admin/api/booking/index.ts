import { resolveActions } from '@/lib/utils'

export * from './types'

import { confirmAll } from './actions/confirm-all'
import { counts } from './actions/counts'
import { find } from './actions/find'
import { findAll } from './actions/find-all'
import { remove } from './actions/remove'
import { setNote } from './actions/set-note'
import { setStatus } from './actions/set-status'

export const adminBooking = resolveActions({ findAll, find, counts, setStatus, confirmAll, setNote, remove })
