'use client'

export * from './types'

import { create } from '@comwit/state'
import { saveActions } from './actions/save'
import { studio } from './model'
import type { AdminStudioActions, AdminStudioState } from './types'

export const useAdminStudio = create<AdminStudioState, AdminStudioActions>(studio, { actions: [saveActions] })
