import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { ThemeProvider } from "@mui/material/styles";
import CssBaseline from "@mui/material/CssBaseline";
import theme from "./theme";
import { APIProvider } from "./contexts/APIContext";
import { MockAPIProvider } from "./contexts/MockAPIContext";
import App from "./App.tsx";

const apiBaseUrl = import.meta.env.VITE_API_BASE_URL as string | undefined;

const Provider = apiBaseUrl
  ? ({ children }: { children: React.ReactNode }) => (
      <APIProvider baseUrl={apiBaseUrl}>{children}</APIProvider>
    )
  : MockAPIProvider;

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <ThemeProvider theme={theme}>
      <CssBaseline />
      <Provider>
        <App />
      </Provider>
    </ThemeProvider>
  </StrictMode>,
);
