import 'server-only'
import { sampleFiles, seedStudio } from './studio'
import { uploadSampleFiles } from './upload'

try {
  const uploads = await uploadSampleFiles(sampleFiles(), '.agents/state/seed-files.json')
  const { added, studioKept } = await seedStudio(uploads)
  console.log(
    `방과 예약 질문 ${added}개를 새로 옮겼습니다. ` +
      (studioKept ? '저장된 연습실 정보가 있어 그대로 두었습니다.' : '연습실 정보와 첫 화면도 옮겼습니다.'),
  )
} catch (error) {
  console.error(
    '견본을 옮기지 못했습니다. DB·저장소 연결과 마이그레이션을 확인한 뒤 다시 실행하세요. 이미 옮긴 것은 건너뜁니다.',
  )
  // DB 오류에는 연결 정보가 섞일 수 있어 종류만 남긴다.
  console.error(error instanceof Error ? error.name : 'UnknownError')
  process.exitCode = 1
}
