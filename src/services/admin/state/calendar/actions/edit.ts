import { action } from '@comwit/state'
import { toast } from '@/lib/components/ui/toast'
import { adminCalendar, type BlockInput } from '@/services/admin/api/calendar'
import { toastError } from '../../reason'
import { calendar } from '../model'
import type { AdminCalendarActions } from '../types'

export const editActions = action<AdminCalendarActions>(({ state }) => {
  class EditActions {
    private model = state(calendar)

    block(input: BlockInput) {
      return this.save(() => adminCalendar.block(input), '예약을 받지 않게 막았어요.')
    }
    unblock(ids: string[]) {
      return this.save(() => adminCalendar.unblock(ids), '다시 예약을 받아요.')
    }

    private async save(work: () => Promise<void>, done: string): Promise<boolean> {
      if (this.model.busy) return false
      this.model.busy = true
      try {
        await work()
        await this.model.sheets.refetch()
        toast.success(done)
        return true
      } catch (error) {
        toastError(error)
        return false
      } finally {
        this.model.busy = false
      }
    }
  }
  return new EditActions()
})
