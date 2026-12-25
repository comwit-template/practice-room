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
    title: '매주 같은 시간, 여덟 주를 한 번에',
    text: '찬 주만 바꾸고 나머지는 그대로 예약하세요.',
    image: photo('floor', 1920, 1080),
    mobileImage: photo('floor-m', 1120, 1400),
  },
  scenes: [
    { name: '다섯', text: '숨을 맞추고 다시 처음부터.', image: wide('move-team') },
    { name: '여섯', text: '혼자 남아 한 동작만 스무 번.', image: wide('move-solo') },
    { name: '일곱', text: '바를 잡고 천천히.', image: wide('move-barre') },
    { name: '여덟', text: '대사를 외우며 동선을 걷고.', image: wide('move-script') },
    { name: '쉬는 시간', text: '물 한 모금 마시고.', image: wide('move-rest') },
    { name: '한 번 더', text: '끝나기 5분 전에도.', image: wide('move-again') },
  ],
  pieces: [
    { name: '바닥', text: '뛰어도 무릎이 덜 아픈 탄성 마루', image: square('piece-floor') },
    { name: '바', text: '높이가 다른 두 줄', image: square('piece-barre') },
    { name: '스피커', text: '휴대폰을 바로 연결해요', image: square('piece-speaker') },
    { name: '거울', text: '커튼을 치면 거울 없이 연습해요', image: square('piece-mirror') },
    { name: '탈의실', text: '방마다 가까운 칸이 있어요', image: square('piece-changing') },
    { name: '테이프', text: '자리를 표시하고 떼어 가세요', image: square('piece-tape') },
  ],
  roomNote: '크기, 정원, 신발과 소리 기준은 견본이에요.',
  priceNote: '견본 요금이에요. 방 하나를 빌리는 값이라 사람이 늘어도 같아요.',
  series: {
    discounts: [
      { weeks: 4, percent: 5 },
      { weeks: 8, percent: 10 },
    ],
    payment: '확정 안내를 받은 뒤 예약한 주를 한 번에 입금해요. 첫 주 사흘 전까지 들어오지 않으면 자리가 풀려요. (견본)',
  },
  refunds: [
    { when: '그 주의 이용 7일 전까지', back: '전액 (견본)' },
    { when: '그 주의 이용 3일 전까지', back: '절반 (견본)' },
    { when: '그 뒤', back: '돌려드리지 않아요 (견본)' },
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
    { title: '들어오는 시간', text: '예약한 시각부터 문이 열려요. 앞 팀이 쓰고 있을 수 있으니 복도에서 기다려 주세요.' },
    { title: '신발', text: '바깥에서 신던 신발은 입구에 두고, 연습용 신발이나 맨발로 들어가 주세요.' },
    { title: '소리', text: '방마다 소리를 줄이는 시각이 달라요. 그 뒤에는 저음을 낮추고 창을 닫아 주세요.' },
    { title: '음식', text: '물과 뚜껑 있는 음료만 들고 들어가요. 식사는 복도 끝 탁자에서 하실 수 있어요.' },
    { title: '촬영', text: '우리 팀 연습은 마음껏 찍으세요. 다른 팀이 나오지 않게만 부탁드려요.' },
    { title: '정리', text: '끝나기 5분 전에 테이프를 떼고 의자와 바를 제자리에 돌려 주세요.' },
  ],
  location: {
    address: '○○시 ○○구 연습길 58, 2층 (견본 주소)',
    mapUrl: '',
    image: wide('entrance'),
    guides: [
      { title: '지하철', text: '○○역 3번 출구에서 걸어서 5분쯤 걸려요.' },
      { title: '차', text: '건물에는 세울 곳이 없어요. 길 건너 공영 주차장을 써 주세요.' },
      { title: '늦은 밤', text: '밤 10시가 넘으면 건물 뒷문으로 드나들어요. 문 여는 번호는 예약 안내에 함께 보내 드려요.' },
    ],
  },
  contact: { phone: '010-0000-0000', email: '', owner: '홍길동', businessNumber: '000-00-00000' },
}

/** 매일 연다. 방마다 여는 시간이 다르면 여기서 나눈다. */
const week: RoomInput['week'] = studio.hours.week.map((hour) => ({ ...hour }))

export const rooms: (RoomInput & { slug: string })[] = [
  {
    slug: 'long',
    name: 'LONG',
    line: '줄을 길게 서도 남는 가장 큰 방',
    text: '한쪽 벽이 모두 거울이에요. 앞뒤로 세 줄을 서도 팔이 닿지 않아서 팀 안무를 맞추기 좋아요.',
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
    line: '낮은 바와 높은 바가 나란한 방',
    text: '창 아래로 두 줄 바가 이어져요. 바닥에 무용 장판을 깔아 토슈즈와 맨발 모두 미끄럽지 않아요.',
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
    line: '대본을 펴고 동선을 걷는 방',
    text: '두꺼운 커튼을 치면 작은 무대가 돼요. 책상과 의자를 원하는 대로 옮겨 장면을 만들어 보세요.',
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
    line: '혼자 한 동작만 붙잡는 작은 방',
    text: '거울 앞 자리 하나에 집중하는 방이에요. 오디션을 앞두고 영상을 찍기에도 넉넉해요.',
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
  { id: 'need', label: '미리 놓아 둘 것이 있으면 적어 주세요', kind: 'text', options: [], required: false },
]
