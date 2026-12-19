"use client";

import dynamic from "next/dynamic";
import type { BlockEditorProps } from "./BlockEditorImpl";

/** BlockNote cần `window`, nên chỉ nạp ở trình duyệt (và tách thành chunk riêng, chỉ tải ở trang dùng nó). */
const BlockEditor = dynamic<BlockEditorProps>(() => import("./BlockEditorImpl"), {
  ssr: false,
  loading: () => <div className="h-24 animate-pulse rounded-md bg-subtle" aria-label="Đang tải trình soạn thảo" />,
});

export default BlockEditor;
