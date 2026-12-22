/*
 * Style cho MUI DataGrid, dùng chung token màu với phần còn lại (CSS variable),
 * nên tự đổi theo light/dark mà không cần truyền isDarkMode.
 */
const v = (name: string) => `var(--${name})`;

export const dataGridClassNames = "rounded-xl border border-border bg-card text-foreground shadow-raised";

export const dataGridSx = {
  border: "none",
  fontFamily: "inherit",
  fontSize: "0.875rem",
  color: v("foreground"),
  backgroundColor: v("card"),
  "--DataGrid-containerBackground": v("muted"),
  "--DataGrid-rowBorderColor": v("border"),
  "& .MuiDataGrid-columnHeaders": {
    borderBottom: `1px solid ${v("border")}`,
  },
  "& .MuiDataGrid-columnHeader": {
    backgroundColor: v("muted"),
    color: v("muted-foreground"),
    fontSize: "0.75rem",
    fontWeight: 600,
  },
  "& .MuiDataGrid-columnHeader:focus, & .MuiDataGrid-cell:focus, & .MuiDataGrid-columnHeader:focus-within, & .MuiDataGrid-cell:focus-within":
    { outline: `2px solid var(--ring)`, outlineOffset: "-2px" },
  "& .MuiDataGrid-columnSeparator": { color: v("border") },
  "& .MuiDataGrid-cell": {
    display: "flex",
    alignItems: "center",
    borderColor: v("border"),
  },
  "& .MuiDataGrid-row:hover": { backgroundColor: v("accent") },
  "& .MuiDataGrid-row.Mui-selected, & .MuiDataGrid-row.Mui-selected:hover": {
    backgroundColor: v("selected"),
  },
  "& .MuiDataGrid-footerContainer": { borderTop: `1px solid ${v("border")}` },
  "& .MuiTablePagination-root, & .MuiIconButton-root, & .MuiDataGrid-iconSeparator, & .MuiDataGrid-sortIcon, & .MuiDataGrid-menuIconButton":
    { color: v("muted-foreground") },
  "& .MuiDataGrid-overlay": { backgroundColor: v("card"), color: v("muted-foreground") },
  "& .MuiDataGrid-withBorderColor": { borderColor: v("border") },
} as const;
