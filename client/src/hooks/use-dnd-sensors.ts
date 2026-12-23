"use client";

import { useEffect, useRef } from "react";
import {
  KeyboardCode,
  type KeyboardCoordinateGetter,
  KeyboardSensor,
  MouseSensor,
  TouchSensor,
  useSensor,
  useSensors,
} from "@dnd-kit/core";

const keyboardCodes = {
  // Không dùng Enter để nhấc: Enter dành cho mở link và menu.
  start: [KeyboardCode.Space],
  cancel: [KeyboardCode.Esc],
  end: [KeyboardCode.Space, KeyboardCode.Enter],
};

/** Chuột, chạm và bàn phím cho mọi vùng kéo thả. `coordinateGetter`: mỗi lần bấm mũi tên thì nhảy tới đâu. */
export const useDndSensors = (coordinateGetter: KeyboardCoordinateGetter) =>
  useSensors(
    // Khoảng cách / độ trễ để bấm link và cuộn bằng tay không bị hiểu là kéo.
    useSensor(MouseSensor, { activationConstraint: { distance: 5 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 200, tolerance: 8 } }),
    useSensor(KeyboardSensor, { coordinateGetter, keyboardCodes }),
  );

export const dragItemId = (id: number) => `drag-item-${id}`;

/**
 * Chuyển chỗ bằng menu làm phần tử được dựng lại ở chỗ mới nên mất focus. Gọi hàm trả về với id vừa chuyển;
 * khi `data` đổi, focus đi theo phần tử đó.
 */
export function useFocusMoved(data: unknown) {
  const moved = useRef<number | null>(null);
  useEffect(() => {
    if (moved.current === null) return;
    document.getElementById(dragItemId(moved.current))?.focus();
    moved.current = null;
  }, [data]);
  return (id: number) => {
    moved.current = id;
  };
}
