import type { Meta, StoryObj } from '@storybook/nextjs-vite'
import RoomDetail from '../../../src/services/app/page/room'

const meta = {
  id: 'app-room',
  title: '사용자/방 하나',
  component: RoomDetail,
  parameters: { nextjs: { navigation: { pathname: '/rooms/barre', segments: [['slug', 'barre']] } } },
} satisfies Meta<typeof RoomDetail>

export default meta
type Story = StoryObj<typeof meta>
export const Default: Story = { name: '기본' }
