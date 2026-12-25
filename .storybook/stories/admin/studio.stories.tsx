import type { Meta, StoryObj } from '@storybook/nextjs-vite'
import { adminRoutes } from '../../../src/lib/admin-routes'
import AdminStudio from '../../../src/services/admin/page/studio'

const meta = {
  id: 'admin-studio',
  title: '어드민/연습실 정보',
  component: AdminStudio,
  parameters: { nextjs: { navigation: { pathname: adminRoutes.studio } } },
} satisfies Meta<typeof AdminStudio>

export default meta
type Story = StoryObj<typeof meta>
export const Default: Story = { name: '기본' }
