import { Suspense } from "react";
import { buildMetadata } from "@/lib/seo";
import { PageBones } from "@/services/app/_components";
import Guide from "@/services/app/page/guide";

export const metadata = buildMetadata({ title: "이용 안내", description: "연습실별 정원과 신발 규정, 소음 제한 시간, 입실과 퇴실 안내입니다.", path: "/guide" });

export default function Page() {
  return (
    <Suspense fallback={<PageBones />}>
      <Guide />
    </Suspense>
  );
}
