import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import { registerSW } from "virtual:pwa-register";

// Self-hosted fonts: only the subsets and weights the app uses.
import "@fontsource/reggae-one/latin-400.css";
import "@fontsource/atma/bengali-700.css";
import "@fontsource/hind-siliguri/bengali-400.css";
import "@fontsource/hind-siliguri/bengali-600.css";
import "@fontsource/hind-siliguri/bengali-700.css";
import "@fontsource/hind-siliguri/latin-400.css";
import "@fontsource/hind-siliguri/latin-600.css";
import "@fontsource/hind-siliguri/latin-700.css";
import "./styles.css";
import "./ink.css";
import "./chat.css";
import "./profile.css";
import "./teacher.css";

import { LangProvider } from "./i18n";
import { StoreProvider } from "./data/store";
import App from "./App";

// Look for a new version whenever the app is opened or brought back, so nobody is stuck
// on an old saved copy; autoUpdate then reloads the page into the new one.
registerSW({
  immediate: true,
  onRegisteredSW(_url, reg) {
    if (!reg) return;
    const check = () => { if (navigator.onLine) void reg.update().catch(() => {}); };
    document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible") check(); });
    window.addEventListener("focus", check);
    setInterval(check, 30 * 60 * 1000);
  },
});

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <LangProvider>
      <StoreProvider>
        <BrowserRouter basename={import.meta.env.BASE_URL.replace(/\/$/, "")}>
          <App />
        </BrowserRouter>
      </StoreProvider>
    </LangProvider>
  </StrictMode>,
);
