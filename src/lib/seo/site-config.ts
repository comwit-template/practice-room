/** 검색 결과와 공유 카드에 쓰는 기본값. 화면마다 다른 값은 buildMetadata({ ... }) 로 바꾼다. */
export const siteConfig = {
  name: "원스모어",
  /** 로고 글자. 관리자와 없는 화면에서 쓴다. 사이트의 이름은 연습실 정보를 따른다. */
  wordmark: "ONCE MORE",
  title: "원스모어 ONCE MORE | 댄스·연기 연습실 대여",
  description: "매주 같은 시간에 최대 8주까지 연습실을 예약할 수 있습니다. 일정이 겹치는 주만 시간이나 방을 바꾸고 할인 후 총액을 확인하세요.",
  /** 1200×630, public/og.png */
  ogImage: "/og.png",
  locale: "ko_KR",
  lang: "ko",
  /** X(트위터) 계정. @ 를 포함해 적는다. */
  twitterHandle: "",
} as const;

export type SiteConfig = typeof siteConfig;
