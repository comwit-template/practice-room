import { Suspense } from "react";
import { buildMetadata } from "@/lib/seo";
import { PageBones } from "@/services/app/_components";
import Booking from "@/services/app/page/booking";

export const metadata = buildMetadata({ title: "예약 확인", description: "예약번호와 전화번호로 신청한 예약을 확인하세요.", path: "/booking", noIndex: true });

export default function Page() {
  return (
    <Suspense fallback={<PageBones />}>
      <Booking />
    </Suspense>
  );
}
