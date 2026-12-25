/** 검색 결과와 공유 카드에 쓰는 기본값. 화면마다 다른 값은 buildMetadata({ ... }) 로 바꾼다. */
export const siteConfig = {
  name: "원스모어",
  /** 로고 글자. 관리자와 없는 화면에서 쓴다. 사이트의 이름은 연습실 정보를 따른다. */
  wordmark: "ONCE MORE",
  title: "원스모어 ONCE MORE | 댄스·연기 연습실 대여",
  description: "매주 같은 시간을 여덟 주까지 한 번에 예약하는 연습실. 이미 찬 주만 다른 시각이나 방으로 바꾸고 총액을 바로 볼 수 있어요.",
  /** 1200×630, public/og.png */
  ogImage: "/og.png",
  locale: "ko_KR",
  lang: "ko",
  /** X(트위터) 계정. @ 를 포함해 적는다. */
  twitterHandle: "",
} as const;

export type SiteConfig = typeof siteConfig;
