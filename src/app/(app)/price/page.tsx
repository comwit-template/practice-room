import { Suspense } from "react";
import { buildMetadata } from "@/lib/seo";
import { PageBones } from "@/services/app/_components";
import PricePage from "@/services/app/page/price";

export const metadata = buildMetadata({ title: "요금", description: "연습실별 평일과 주말 대관료, 정기 대관 할인, 결제와 취소 기준을 확인할 수 있습니다.", path: "/price" });

export default function Page() {
  return (
    <Suspense fallback={<PageBones />}>
      <PricePage />
    </Suspense>
  );
}
