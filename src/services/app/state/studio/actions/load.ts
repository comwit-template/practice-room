import { action } from '@comwit/state'
import { studio } from '../model'
import type { StudioActions } from '../types'

export const loadActions = action<StudioActions>(({ state }) => {
  class LoadActions {
    private model = state(studio)
    async refresh() {
      await this.model.view.refetch()
    }
  }
  return new LoadActions()
})
