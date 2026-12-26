import type { ImageAsset } from '@/lib/image'
import type { QuestionInput, RoomInput, Studio } from '@/lib/studio'

/** 견본 사진. 만든 방법은 docs/images.md 에 있다. */
const photo = (name: string, width: number, height: number): ImageAsset => ({ url: `/studio/${name}.webp`, width, height, thumb: `/studio/${name}-s.webp` })
/** 가로 3:2. 방과 연습하는 모습 */
const wide = (name: string) => photo(name, 1536, 1024)
/** 정사각형. 바닥과 함께 쓰는 것 */
const square = (name: string) => photo(name, 1024, 1024)
const at = (hour: number, minute = 0) => hour * 60 + minute

export const studio: Studio = {
  name: 'ONCE MORE',
  koreanName: '원스모어',
  hero: {
    title: '매주 같은 시간에 최대 8주까지',
    text: '겹치는 주만 시간이나 방을 바꿀 수 있습니다.',
    image: photo('floor', 1920, 1080),
    mobileImage: photo('floor-m', 1120, 1400),
  },
  scenes: [
    { name: '팀 안무', text: 'LONG은 최대 24명이 함께 연습할 수 있습니다.', image: wide('move-team') },
    { name: '개인 연습', text: 'SOLO에는 촬영용 휴대폰 삼각대가 있습니다.', image: wide('move-solo') },
    { name: '발레', text: 'BARRE에서 고정 바와 이동식 바를 함께 쓸 수 있습니다.', image: wide('move-barre') },
    { name: '연극', text: 'SCRIPT에는 긴 책상과 의자 6개, 보면대 4개가 있습니다.', image: wide('move-script') },
    { name: '휴식', text: '연습실에는 물과 뚜껑이 있는 음료만 반입할 수 있습니다.', image: wide('move-rest') },
    { name: '마무리', text: '종료 5분 전에는 테이프를 떼고 장비를 정리해 주세요.', image: wide('move-again') },
  ],
  pieces: [
    { name: '바닥', text: 'LONG과 SOLO는 탄성 마루', image: square('piece-floor') },
    { name: '바', text: 'BARRE에 고정 바 두 줄과 이동식 바 2개', image: square('piece-barre') },
    { name: '스피커', text: '휴대폰 연결 가능', image: square('piece-speaker') },
    { name: '거울', text: '커튼으로 거울을 가리고 연습 가능', image: square('piece-mirror') },
    { name: '탈의실', text: '각 연습실 근처에 위치', image: square('piece-changing') },
    { name: '테이프', text: '동선 표시용으로 사용 후 제거', image: square('piece-tape') },
  ],
  roomNote: '',
  priceNote: '대관료는 연습실 한 곳의 시간당 요금입니다. 정원 내에서는 인원에 따른 추가 요금이 없습니다.',
  series: {
    discounts: [
      { weeks: 4, percent: 5 },
      { weeks: 8, percent: 10 },
    ],
    payment: '예약 확정 안내를 받은 후 전체 대관료를 한 번에 입금해 주세요. 첫 이용일 3일 전까지 입금하지 않으면 예약을 취소합니다.',
  },
  refunds: [
    { when: '이용일 7일 전까지', back: '전액 환불' },
    { when: '이용일 6~3일 전', back: '50% 환불' },
    { when: '이용일 2일 전부터', back: '환불 불가' },
  ],
  hours: {
    week: Array.from({ length: 7 }, () => ({ open: true, opensAt: at(10), closesAt: at(23) })),
    closures: [
      { day: '01-01', name: '새해 첫날' },
      { day: '2027-02-07', name: '설날' },
    ],
  },
  booking: { step: 30, unit: 30, before: 0, after: 0, lead: 120, months: 3 },
  guides: [
    { title: '입실', text: '예약 시작 시간부터 입실할 수 있습니다. 일찍 도착하면 복도에서 기다려 주세요.' },
    { title: '신발', text: '외부 신발은 입구에 두고 각 연습실의 신발 규정을 따라 주세요.' },
    { title: '소음', text: '각 연습실의 소음 제한 시간부터 저음을 낮추고 창문을 닫아 주세요.' },
    { title: '음식', text: '물과 뚜껑이 있는 음료만 반입할 수 있습니다. 식사는 복도 끝 탁자를 이용해 주세요.' },
    { title: '촬영', text: '다른 팀이 화면에 나오지 않는 범위에서 연습을 촬영할 수 있습니다.' },
    { title: '정리', text: '종료 5분 전에는 테이프를 떼고 의자와 바를 제자리에 돌려 주세요.' },
  ],
  location: {
    address: '○○시 ○○구 연습길 58, 2층',
    mapUrl: '',
    image: wide('entrance'),
    guides: [
      { title: '지하철', text: '○○역 3번 출구에서 도보 약 5분' },
      { title: '주차', text: '건물에 주차 공간이 없습니다. 길 건너 공영주차장을 이용해 주세요.' },
      { title: '야간 출입', text: '밤 10시 이후에는 건물 뒷문을 이용해 주세요. 출입 번호는 예약 안내와 함께 보내 드립니다.' },
    ],
  },
  contact: { phone: '010-0000-0000', email: '', owner: '', businessNumber: '' },
}

/** 매일 연다. 방마다 여는 시간이 다르면 여기서 나눈다. */
const week: RoomInput['week'] = studio.hours.week.map((hour) => ({ ...hour }))

export const rooms: (RoomInput & { slug: string })[] = [
  {
    slug: 'long',
    name: 'LONG',
    line: '단체 안무와 대형 연습',
    text: '긴 벽 한 면을 채운 거울을 보며 팀 동선을 맞출 수 있습니다. 스피커와 믹서, 무선 마이크 2대를 제공합니다.',
    price: 28000,
    weekendPrice: 35000,
    maxPeople: 24,
    minMinutes: 120,
    maxMinutes: 360,
    photos: [wide('long-1'), wide('long-2'), wide('long-3')],
    floor: '탄성 마루',
    shoes: '실내용 운동화, 맨발',
    quietFrom: at(22),
    specs: [{ name: '크기', value: '12m × 9m' }, { name: '거울', value: '긴 벽 한 면' }],
    included: ['스피커와 믹서', '무선 마이크 둘', '접이식 의자', '선풍기'],
    week,
    active: true,
  },
  {
    slug: 'barre',
    name: 'BARRE',
    line: '발레와 무용 연습',
    text: '높이가 다른 고정 바 두 줄과 이동식 바 2개가 있습니다. 무용 장판에서는 토슈즈와 연습용 슈즈를 신거나 맨발로 연습할 수 있습니다.',
    price: 22000,
    weekendPrice: 28000,
    maxPeople: 14,
    minMinutes: 60,
    maxMinutes: 360,
    photos: [wide('barre-1'), wide('barre-2'), wide('barre-3')],
    floor: '무용 장판',
    shoes: '토슈즈, 연습용 슈즈, 맨발',
    quietFrom: at(21),
    specs: [{ name: '크기', value: '9m × 7m' }, { name: '바', value: '벽 고정 두 줄, 이동식 둘' }],
    included: ['스피커', '이동식 바', '요가 매트', '송진 상자'],
    week,
    active: true,
  },
  {
    slug: 'script',
    name: 'SCRIPT',
    line: '대본 리딩과 장면 연습',
    text: '세 면에 두꺼운 커튼이 있습니다. 장면과 동선에 맞게 긴 책상과 의자 6개를 옮길 수 있습니다.',
    price: 16000,
    weekendPrice: 20000,
    maxPeople: 10,
    minMinutes: 60,
    maxMinutes: 480,
    photos: [wide('script-1'), wide('script-2'), wide('script-3')],
    floor: '나무 마루',
    shoes: '실내화, 굽 낮은 구두',
    quietFrom: null,
    specs: [{ name: '크기', value: '7m × 6m' }, { name: '커튼', value: '세 면' }],
    included: ['긴 책상 하나', '나무 의자 여섯', '보면대 넷', '스탠드 조명'],
    week,
    active: true,
  },
  {
    slug: 'solo',
    name: 'SOLO',
    line: '개인 연습과 오디션 촬영',
    text: '최대 3명이 함께 쓰는 연습실입니다. 벽면 거울로 동작을 확인하고 휴대폰 삼각대로 오디션 영상을 촬영할 수 있습니다.',
    price: 11000,
    weekendPrice: 14000,
    maxPeople: 3,
    minMinutes: 60,
    maxMinutes: 240,
    photos: [wide('solo-1'), wide('solo-2'), wide('solo-3')],
    floor: '탄성 마루',
    shoes: '실내용 운동화, 맨발',
    quietFrom: at(22),
    specs: [{ name: '크기', value: '4m × 5m' }, { name: '거울', value: '한 면' }],
    included: ['스피커', '휴대폰 삼각대', '요가 매트'],
    week,
    active: true,
  },
]

export const questions: (QuestionInput & { id: string })[] = [
  { id: 'kind', label: '무엇을 연습하세요?', kind: 'choice', options: ['춤', '무용', '뮤지컬', '연기'], required: true },
  { id: 'need', label: '미리 준비할 물품 (선택)', kind: 'text', options: [], required: false },
]
