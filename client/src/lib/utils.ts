/*
 * Style cho MUI DataGrid, dùng chung token màu với phần còn lại (CSS variable),
 * nên tự đổi theo light/dark mà không cần truyền isDarkMode.
 */
const v = (name: string) => `rgb(var(--${name}))`;

export const dataGridClassNames = "rounded-xl border border-line bg-surface text-ink shadow-card";

export const dataGridSx = {
  border: "none",
  fontFamily: "inherit",
  fontSize: "0.875rem",
  color: v("ink"),
  backgroundColor: v("surface"),
  "--DataGrid-containerBackground": v("canvas"),
  "--DataGrid-rowBorderColor": v("line"),
  "& .MuiDataGrid-columnHeaders": {
    borderBottom: `1px solid ${v("line")}`,
  },
  "& .MuiDataGrid-columnHeader": {
    backgroundColor: v("canvas"),
    color: v("muted"),
    fontSize: "0.75rem",
    fontWeight: 600,
    textTransform: "uppercase",
    letterSpacing: "0.04em",
  },
  "& .MuiDataGrid-columnHeader:focus, & .MuiDataGrid-cell:focus, & .MuiDataGrid-columnHeader:focus-within, & .MuiDataGrid-cell:focus-within":
    { outline: `2px solid rgb(var(--primary) / 0.5)`, outlineOffset: "-2px" },
  "& .MuiDataGrid-columnSeparator": { color: v("line") },
  "& .MuiDataGrid-cell": {
    display: "flex",
    alignItems: "center",
    borderColor: v("line"),
  },
  "& .MuiDataGrid-row:hover": { backgroundColor: v("subtle") },
  "& .MuiDataGrid-row.Mui-selected, & .MuiDataGrid-row.Mui-selected:hover": {
    backgroundColor: `rgb(var(--primary) / 0.08)`,
  },
  "& .MuiDataGrid-footerContainer": { borderTop: `1px solid ${v("line")}` },
  "& .MuiTablePagination-root, & .MuiIconButton-root, & .MuiDataGrid-iconSeparator, & .MuiDataGrid-sortIcon, & .MuiDataGrid-menuIconButton":
    { color: v("muted") },
  "& .MuiDataGrid-overlay": { backgroundColor: `rgb(var(--surface) / 0.7)`, color: v("muted") },
  "& .MuiDataGrid-withBorderColor": { borderColor: v("line") },
} as const;
