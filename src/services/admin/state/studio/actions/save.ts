import { action } from '@comwit/state'
import { toast } from '@/lib/components/ui/toast'
import { adminStudio, type StudioContent } from '@/services/admin/api/studio'
import { toastError } from '../../reason'
import { studio } from '../model'
import type { AdminStudioActions } from '../types'

export const saveActions = action<AdminStudioActions>(({ state }) => {
  class SaveActions {
    private model = state(studio)

    async save(content: StudioContent) {
      if (this.model.busy) return
      this.model.busy = true
      try {
        await adminStudio.save(content)
        await this.model.content.refetch()
        toast.success('저장했어요. 사이트에 바로 보여요.')
      } catch (error) {
        toastError(error)
      } finally {
        this.model.busy = false
      }
    }
  }
  return new SaveActions()
})
