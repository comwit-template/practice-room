import type { Meta, StoryObj } from '@storybook/nextjs-vite'
import Guide from '../../../src/services/app/page/guide'

const meta = {
  id: 'app-guide',
  title: '사용자/이용 안내',
  component: Guide,
  parameters: { nextjs: { navigation: { pathname: '/guide' } } },
} satisfies Meta<typeof Guide>

export default meta
type Story = StoryObj<typeof meta>
export const Default: Story = { name: '기본' }
