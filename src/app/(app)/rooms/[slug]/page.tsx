import type { Metadata } from "next";
import { connection } from "next/server";
import { Suspense } from "react";
import { buildMetadata } from "@/lib/seo";
import { PageBones } from "@/services/app/_components";
import RoomDetail from "@/services/app/page/room";
import { studioApi } from "@/services/app/state/source";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const { rooms } = await studioApi.find();
  const room = rooms.find((item) => item.slug === slug);
  if (!room) return { title: "연습실", robots: { index: false, follow: false } };
  return buildMetadata({ title: room.name, description: `${room.line}. ${room.floor}, ${room.maxPeople}명까지.`, path: `/rooms/${slug}`, ogImage: room.photos[0].url });
}

// 본문은 정적이다. 화면이 주소의 slug 를 직접 읽는다(src/app/.ai.md → Data routes).
export default function Page() {
  return (
    <>
      <Suspense fallback={<PageBones />}>
        <RoomDetail />
      </Suspense>
      <Suspense>
        <Connection />
      </Suspense>
    </>
  );
}

async function Connection() {
  await connection();
  return null;
}
