"use client";

import { useEffect, useState } from "react";
import {
  type ColumnDef,
  type ColumnDefTemplate,
  getCoreRowModel,
  getPaginationRowModel,
  getSortedRowModel,
  type RowData,
  type SortingFn,
  type SortingState,
  useReactTable,
} from "@tanstack/react-table";
import { ArrowDown, ArrowUp, ArrowUpDown, ChevronLeft, ChevronRight } from "lucide-react";
import FieldSelect from "@/components/FieldSelect";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { cn } from "@/lib/utils";

declare module "@tanstack/react-table" {
  interface ColumnMeta<TData extends RowData, TValue> {
    className?: string;
  }
}

const PAGE_SIZES = [25, 50, 100].map((n) => ({ value: n, label: String(n) }));
const SKELETON_ROWS = 8;
const NO_ROWS: never[] = [];

const collator = new Intl.Collator("vi", { numeric: true });
/** Số so theo số, chữ so theo tiếng Việt và hiểu PRJ-9 đứng trước PRJ-10. Ô trống (undefined) luôn ở cuối. */
const compare: SortingFn<RowData> = (a, b, id) => {
  const [x, y] = [a.getValue(id), b.getValue(id)];
  return typeof x === "number" && typeof y === "number" ? x - y : collator.compare(String(x), String(y));
};

/**
 * Gọi thẳng hàm vẽ thay vì flexRender: flexRender coi hàm là component, nên cột khai báo trong trang sẽ bị dựng lại
 * (mất focus, đóng menu) mỗi lần trang render.
 */
const draw = <C extends object>(template: ColumnDefTemplate<C> | undefined, context: C) =>
  typeof template === "function" ? template(context) : template;

type Props<T> = {
  label: string;
  columns: ColumnDef<T>[];
  data: T[] | undefined;
  getRowId: (row: T) => string;
  pageSize?: number;
  /** Đổi giá trị này (vd. bộ lọc) thì về trang đầu. */
  resetPageOn?: string;
  /** Đang tải kết quả mới, các dòng đang hiện là kết quả cũ. */
  stale?: boolean;
  /** Đặt chiều rộng tối thiểu để màn hẹp cuộn ngang trong khung bảng. */
  className?: string;
};

/** Bảng dùng chung: header dính, sắp xếp theo cột, phân trang. `data` chưa có thì hiện khung chờ. */
function DataTable<T>({ label, columns, data, getRowId, pageSize = 25, resetPageOn, stale, className }: Props<T>) {
  const [sorting, setSorting] = useState<SortingState>([]);
  const [pagination, setPagination] = useState({ pageIndex: 0, pageSize });
  const total = data?.length ?? 0;
  const lastPage = Math.max(0, Math.ceil(total / pagination.pageSize) - 1);
  const pageIndex = Math.min(pagination.pageIndex, lastPage);

  useEffect(() => setPagination((p) => ({ ...p, pageIndex: 0 })), [resetPageOn]);

  const table = useReactTable({
    data: data ?? NO_ROWS,
    columns,
    getRowId,
    defaultColumn: { sortingFn: compare as SortingFn<T>, sortUndefined: "last", sortDescFirst: false },
    state: { sorting, pagination: { ...pagination, pageIndex } },
    onSortingChange: setSorting,
    onPaginationChange: setPagination,
    // Sửa một dòng ở trang 3 thì vẫn ở trang 3.
    autoResetPageIndex: false,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
  });

  const first = pageIndex * pagination.pageSize;
  return (
    <div className="overflow-hidden rounded-lg border border-border">
      <div className="**:data-[slot=table-container]:max-h-[640px]" aria-busy={!data || stale}>
        <Table aria-label={label} className={className}>
          <TableHeader className="sticky top-0 z-10 bg-muted shadow-[inset_0_-1px_0_var(--border)]">
            {table.getHeaderGroups().map((group) => (
              <TableRow key={group.id} className="hover:bg-transparent">
                {group.headers.map(({ id, column, getContext }) => {
                  const sorted = column.getIsSorted();
                  const Icon = sorted === "asc" ? ArrowUp : sorted === "desc" ? ArrowDown : ArrowUpDown;
                  const text = draw(column.columnDef.header, getContext());
                  return (
                    <TableHead
                      key={id}
                      className={cn("px-3 text-xs text-muted-foreground", column.columnDef.meta?.className)}
                      aria-sort={sorted === "asc" ? "ascending" : sorted === "desc" ? "descending" : undefined}
                    >
                      {column.getCanSort() ? (
                        <button
                          type="button"
                          onClick={column.getToggleSortingHandler()}
                          className="group -mx-1 inline-flex items-center in-[.text-right]:flex-row-reverse gap-1 rounded-sm px-1 py-1 hover:text-foreground"
                        >
                          {text}
                          <Icon
                            className={cn("size-3.5", !sorted && "opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100")}
                            aria-hidden
                          />
                        </button>
                      ) : (
                        text
                      )}
                    </TableHead>
                  );
                })}
              </TableRow>
            ))}
          </TableHeader>
          <TableBody className={cn("transition-opacity", stale && "opacity-60")}>
            {data
              ? table.getRowModel().rows.map((row) => (
                  <TableRow key={row.id} className="h-10 hover:bg-accent">
                    {row.getVisibleCells().map((cell) => (
                      <TableCell key={cell.id} className={cn("px-3 py-1", cell.column.columnDef.meta?.className)}>
                        {draw(cell.column.columnDef.cell, cell.getContext())}
                      </TableCell>
                    ))}
                  </TableRow>
                ))
              : Array.from({ length: SKELETON_ROWS }, (_, i) => (
                  <TableRow key={i} className="h-10 hover:bg-transparent">
                    {table.getVisibleLeafColumns().map((c) => (
                      <TableCell key={c.id} className={cn("px-3 py-1", c.columnDef.meta?.className)}>
                        <Skeleton className="h-4 w-full min-w-10" />
                      </TableCell>
                    ))}
                  </TableRow>
                ))}
          </TableBody>
        </Table>
      </div>
      <div className="flex flex-wrap items-center justify-end gap-x-4 gap-y-2 border-t border-border px-3 py-2 text-sm text-muted-foreground">
        <div className="flex items-center gap-2">
          <span>Số dòng mỗi trang</span>
          <FieldSelect
            label="Số dòng mỗi trang"
            value={pagination.pageSize}
            options={PAGE_SIZES}
            onChange={(size) => setPagination({ pageIndex: 0, pageSize: size })}
            trigger={<Button variant="outline" size="sm" />}
          />
        </div>
        <span className="tabular-nums" role="status">
          {total ? `${first + 1}–${Math.min(first + pagination.pageSize, total)} trong ${total}` : data ? "0 dòng" : "Đang tải…"}
        </span>
        <div className="flex gap-1">
          <Button variant="ghost" size="icon" aria-label="Trang trước" title="Trang trước" disabled={pageIndex === 0} onClick={() => table.previousPage()}>
            <ChevronLeft aria-hidden />
          </Button>
          <Button variant="ghost" size="icon" aria-label="Trang sau" title="Trang sau" disabled={pageIndex >= lastPage} onClick={() => table.nextPage()}>
            <ChevronRight aria-hidden />
          </Button>
        </div>
      </div>
    </div>
  );
}

export default DataTable;
