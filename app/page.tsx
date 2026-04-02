"use client";

import dynamic from "next/dynamic";

const Render = dynamic(() => import("@/components/Render"), { ssr: false });

export default function Page() {
  return <Render />;
}
