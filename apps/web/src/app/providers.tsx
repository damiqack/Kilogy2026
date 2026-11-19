import { App as AntApp, ConfigProvider } from "antd";
import enUS from "antd/locale/en_US";
import { useMemo, type ReactNode } from "react";
import { BrowserRouter, MemoryRouter } from "react-router-dom";
import { AuthProvider } from "../data/auth";
import { StoreProvider } from "../data/store";
import { buildTheme } from "../theme/theme";

/**
 * App-wide providers: theme, locale, data store, router and staff sign-in.
 * The app uses one light theme (navy sidebar, light content); there is no dark mode.
 */
/**
 * VITE_ROUTER=memory keeps navigation inside the app instead of the address bar, for builds hosted
 * where the page's own URL can't change (e.g. the shareable demo link). Default: normal URLs.
 */
const Router = import.meta.env.VITE_ROUTER === "memory" ? MemoryRouter : BrowserRouter;

export function Providers({ children }: { children: ReactNode }) {
  const theme = useMemo(() => buildTheme(), []);
  return (
    <ConfigProvider theme={theme} locale={enUS}>
      <AntApp>
        <StoreProvider>
          <Router>
            <AuthProvider>{children}</AuthProvider>
          </Router>
        </StoreProvider>
      </AntApp>
    </ConfigProvider>
  );
}
