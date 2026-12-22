"use client";

import { useMemo } from "react";
import { createTheme, ThemeProvider } from "@mui/material/styles";
import { useAppSelector } from "@/app/redux";

/** Cho component MUI (DataGrid, menu phân trang…) theo cùng chế độ sáng/tối, font và màu chính. */
const MuiThemeBridge = ({ children }: { children: React.ReactNode }) => {
  const isDarkMode = useAppSelector((s) => s.global.isDarkMode);
  const theme = useMemo(
    () =>
      createTheme({
        palette: {
          mode: isDarkMode ? "dark" : "light",
          primary: { main: "#1868db" },
          ...(isDarkMode ? { background: { paper: "#242528", default: "#1f1f21" } } : {}),
        },
        typography: { fontFamily: "inherit" },
        shape: { borderRadius: 8 },
      }),
    [isDarkMode],
  );
  return <ThemeProvider theme={theme}>{children}</ThemeProvider>;
};

export default MuiThemeBridge;
