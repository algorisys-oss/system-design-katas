import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "@algorisys/zen-ui-react/styles";
import "./index.css";
import { App } from "./app";
import { isEmbedded, requestedKata } from "./skillzengine/bridge";

// Project base theme: "hacker". We re-bind zen-ui's --zen-* tokens under
// :root[data-theme="hacker"] in index.css, so setting the attribute before
// first paint themes every zen-ui component + our shell. (No flash.)
document.documentElement.setAttribute("data-theme", "hacker");

// Inside SkillzEngine, ?se_kata=<slug> names the chapter to open. Set the route
// before the first render, so the home page never flashes.
const wanted = requestedKata();
if (isEmbedded && wanted && window.location.pathname === import.meta.env.BASE_URL) {
  window.history.replaceState(
    null,
    "",
    `${import.meta.env.BASE_URL}learn/${encodeURIComponent(wanted)}${window.location.search}`,
  );
}

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
