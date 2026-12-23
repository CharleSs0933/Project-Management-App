"use client";

import "@blocknote/mantine/style.css";
import "./blockEditor.css";
import { useEffect, useRef } from "react";
import { vi } from "@blocknote/core/locales";
import { useCreateBlockNote } from "@blocknote/react";
import { BlockNoteView } from "@blocknote/mantine";
import { useAppSelector } from "@/app/redux";
import { cn } from "@/lib/utils";

export type BlockEditorProps = {
  /** Nội dung Markdown ban đầu (hoặc nội dung đang hiển thị khi chỉ đọc). */
  markdown: string;
  editable?: boolean;
  /** Gọi với Markdown mới mỗi khi nội dung đổi (chỉ khi editable). */
  onChange?: (markdown: string) => void;
  autoFocus?: boolean;
};

/**
 * Editor kiểu Notion (BlockNote, MPL-2.0). Lưu và nạp bằng Markdown, nên định dạng chỉ BlockNote có
 * (màu chữ, căn lề…) sẽ không được giữ khi lưu. Chỉ dùng các gói miễn phí, không dùng @blocknote/xl-*.
 */
export default function BlockEditorImpl({ markdown, editable = false, onChange, autoFocus }: BlockEditorProps) {
  const isDarkMode = useAppSelector((s) => s.global.isDarkMode);
  const editor = useCreateBlockNote({ dictionary: vi });
  // Markdown do chính editor phát ra gần nhất: khi prop quay lại đúng giá trị đó thì không nạp lại (tránh nhảy con trỏ).
  const emitted = useRef<string | null>(null);
  // Đang nạp nội dung bằng code: không báo onChange, để "Lưu" khi chưa sửa gì không ghi đè bản gốc bằng bản đã chuẩn hóa.
  const loading = useRef(false);

  useEffect(() => {
    if (markdown === emitted.current) return;
    const blocks = markdown.trim() ? editor.tryParseMarkdownToBlocks(markdown) : [];
    loading.current = true;
    try {
      editor.replaceBlocks(editor.document, blocks.length ? blocks : [{ type: "paragraph" }]);
    } finally {
      loading.current = false;
    }
    emitted.current = markdown;
    if (autoFocus) editor.focus();
  }, [editor, markdown, autoFocus]);

  return (
    <BlockNoteView
      editor={editor}
      editable={editable}
      theme={isDarkMode ? "dark" : "light"}
      className={cn("block-editor", editable ? "block-editor--editing" : "block-editor--readonly")}
      onChange={() => {
        if (!editable || !onChange || loading.current) return;
        const md = editor.blocksToMarkdownLossy(editor.document).trim();
        emitted.current = md;
        onChange(md);
      }}
    />
  );
}
