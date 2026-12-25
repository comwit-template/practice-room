import type { Meta, StoryObj } from '@storybook/nextjs-vite'
import { expect, userEvent, within } from 'storybook/test'
import Reserve from '../../../src/services/app/page/reserve'

const meta = {
  id: 'app-reserve',
  title: '사용자/예약',
  component: Reserve,
  parameters: { nextjs: { navigation: { pathname: '/reserve' } } },
} satisfies Meta<typeof Reserve>

export default meta
type Story = StoryObj<typeof meta>
export const Default: Story = {
  name: '여덟 주 고르기',
  play: async ({ canvasElement }) => {
    const marks = await within(canvasElement).findAllByRole('button', { name: /^\d주째/ })
    await expect(marks).toHaveLength(8)
  },
}
export const OneWeek: Story = {
  name: '찬 주 누르기',
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    await userEvent.click((await canvas.findAllByRole('button', { name: /이미 참$/ }))[0])
    await expect(await canvas.findByText('같은 시각, 다른 방')).toBeVisible()
  },
}
