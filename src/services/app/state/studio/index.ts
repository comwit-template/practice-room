'use client'

export * from './types'

import { create } from '@comwit/state'
import { loadActions } from './actions/load'
import { studio } from './model'
import type { StudioActions, StudioState } from './types'

export const useStudio = create<StudioState, StudioActions>(studio, { actions: [loadActions] })
