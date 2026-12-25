import { action } from '@comwit/state'
import { toast } from '@/lib/components/ui/toast'
import { dayLabel } from '@/lib/booking'
import { popup } from '@/lib/popup'
import type { Booking, BookingInput } from '@/lib/studio'
import { bookingApi } from '../../source'
import { booking } from '../model'
import type { BookingActions } from '../types'

const reason = (error: unknown) => (error instanceof Error ? error.message : '문제가 생겼어요. 다시 시도해 주세요.')

export const requestActions = action<BookingActions>(({ state }) => {
  class RequestActions {
    private model = state(booking)

    async request(input: BookingInput) {
      const done = await this.run(async () => {
        this.model.shown = await bookingApi.create(input)
        return true
      })
      // 막 신청한 시각이 달력에 바로 찬 것으로 보이게 하고, 거절됐다면 그 사이 바뀐 모습을 보여 준다.
      await Promise.all([this.model.calendar.refetch(), this.model.recent.refetch()])
      return done ?? false
    }

    async find(code: string, phone: string) {
      const found = await this.run(() => bookingApi.find(code, phone))
      if (found?.length) this.model.shown = found
      return Boolean(found?.length)
    }

    show(next: Booking[]) {
      this.model.shown = next
    }

    async cancel(weeks: Booking[]) {
      const [first] = weeks
      if (!first) return
      const paid = weeks.some(({ status }) => status === 'confirmed')
      const ok = await popup.confirm({
        title: weeks.length > 1 ? `남은 ${weeks.length}주를 모두 취소할까요?` : `${dayLabel(first.day)} 한 주만 취소할까요?`,
        description: `그 시각이 다른 분에게 다시 열려요.${paid ? ' 이미 낸 돈은 취소 기준에 따라 돌려드려요.' : ''}${weeks.length > 1 ? '' : ' 다른 주는 그대로예요.'}`,
        confirmText: weeks.length > 1 ? '모두 취소' : '이 주만 취소',
        cancelText: '그대로 두기',
        destructive: true,
      })
      if (!ok) return
      await this.run(async () => {
        this.model.shown = await bookingApi.cancel(first.code, first.phone, weeks.map(({ id }) => id))
      })
      await Promise.all([this.model.calendar.refetch(), this.model.recent.refetch()])
    }

    private async run<T>(work: () => Promise<T>): Promise<T | null> {
      if (this.model.busy) return null
      this.model.busy = true
      try {
        return await work()
      } catch (error) {
        toast.error(reason(error))
        return null
      } finally {
        this.model.busy = false
      }
    }
  }
  return new RequestActions()
})
