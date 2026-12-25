import { Suspense } from "react";
import { buildMetadata } from "@/lib/seo";
import { PageBones } from "@/services/app/_components";
import Guide from "@/services/app/page/guide";

export const metadata = buildMetadata({ title: "이용 안내", description: "들어오는 시간, 신발과 소리 기준, 방마다의 정원과 들어 있는 것을 미리 보세요.", path: "/guide" });

export default function Page() {
  return (
    <Suspense fallback={<PageBones />}>
      <Guide />
    </Suspense>
  );
}
