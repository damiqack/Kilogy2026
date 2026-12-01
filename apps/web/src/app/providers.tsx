import { App as AntApp, ConfigProvider } from "antd";
import enUS from "antd/locale/en_US";
import { useMemo, type ReactNode } from "react";
import { BrowserRouter, HashRouter, MemoryRouter } from "react-router-dom";
import { AuthProvider } from "../data/auth";
import { LanguageProvider } from "../components/Lang";
import { StoreProvider } from "../data/store";
import { buildTheme } from "../theme/theme";

/**
 * How page addresses work, set at build time with VITE_ROUTER:
 * - (default) normal URLs, for the dev server and hosts that send every path to index.html.
 * - "hash": URLs like /kilogy/#/quotes, for plain static hosting such as a school public_html folder.
 * - "memory": navigation stays inside the app, for the shareable Claude demo link.
 */
const Router = import.meta.env.VITE_ROUTER === "memory" ? MemoryRouter : import.meta.env.VITE_ROUTER === "hash" ? HashRouter : BrowserRouter;

/**
 * App-wide providers: theme, locale, data store, router and staff sign-in.
 * The app uses one light theme (navy sidebar, light content); there is no dark mode.
 */
export function Providers({ children }: { children: ReactNode }) {
  const theme = useMemo(() => buildTheme(), []);
  return (
    <ConfigProvider theme={theme} locale={enUS}>
      <AntApp>
        <StoreProvider>
          <Router>
            <AuthProvider><LanguageProvider>{children}</LanguageProvider></AuthProvider>
          </Router>
        </StoreProvider>
      </AntApp>
    </ConfigProvider>
  );
}
