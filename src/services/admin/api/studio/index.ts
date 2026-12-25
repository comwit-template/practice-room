import { resolveActions } from '@/lib/utils'

export * from './types'

import { find } from './actions/find'
import { save } from './actions/save'

export const adminStudio = resolveActions({ find, save })
