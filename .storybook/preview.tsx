import type { Preview } from '@storybook/nextjs-vite'
import { RootLayoutClient } from '../src/lib/layout/client'
import '@fontsource-variable/anybody/wdth.css'
import '../src/app/globals.css'
import './preview.css'
import { withPageShell } from './stories/shell'
import { adminUser } from './mocks/api/admin-user'
import { resetData } from './mocks/api/admin-data'
import { initialUserForPage } from './mocks/session'

const preview: Preview = {
  beforeEach(context) {
    resetData()
    localStorage.removeItem('once-more:sample-bookings')
    adminUser.getMe.mockReset().mockImplementation(async () =>
      initialUserForPage(context.title, context.parameters.nextjs?.navigation?.pathname),
    )
  },
  parameters: {
    layout: 'fullscreen',
    nextjs: { appDirectory: true },
    options: {
      storySort: {
        order: ['디자인 시스템', '사용자', '어드민', ['예약', '시간 막기', '방과 요금', '연습실 정보', '내 계정', '로그인'], '*'],
      },
    },
  },
  decorators: [
    withPageShell,
    (Story, context) => (
      <RootLayoutClient key={context.id}>
        <Story />
      </RootLayoutClient>
    ),
  ],
}

export default preview
