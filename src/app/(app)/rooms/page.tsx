import { Suspense } from "react";
import { buildMetadata } from "@/lib/seo";
import { PageBones } from "@/services/app/_components";
import Rooms from "@/services/app/page/rooms";

export const metadata = buildMetadata({ title: "연습실", description: "팀 안무, 무용, 연기, 혼자 하는 연습까지 쓰임이 다른 방의 사진과 정원, 요금을 보세요.", path: "/rooms" });

export default function Page() {
  return (
    <Suspense fallback={<PageBones />}>
      <Rooms />
    </Suspense>
  );
}
