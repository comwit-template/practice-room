import type { Meta, StoryObj } from '@storybook/nextjs-vite'
import { expect, userEvent, within } from 'storybook/test'
import BookingPage from '../../../src/services/app/page/booking'

const meta = {
  id: 'app-booking',
  title: '사용자/예약 확인',
  component: BookingPage,
  parameters: { nextjs: { navigation: { pathname: '/booking' } } },
} satisfies Meta<typeof BookingPage>

export default meta
type Story = StoryObj<typeof meta>
export const Default: Story = { name: '기본' }
export const NotFound: Story = {
  name: '맞는 예약이 없음',
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    await userEvent.type(await canvas.findByLabelText(/예약번호/), 'ABCD2345')
    await userEvent.type(canvas.getByLabelText(/전화번호/), '01000000000')
    await userEvent.click(canvas.getByRole('button', { name: '예약 찾기' }))
    await expect(await canvas.findByText(/맞는 예약이 없어요/)).toBeVisible()
  },
}
