import React, { lazy, Suspense } from "react";
import { createRoot } from "react-dom/client";
import App from "./App.jsx";
import "./styles/index.css";
import "./styles/enhancements.css";

// Isolated demo route. Lazy-loaded so its code never ships with the main site;
// the dev server and `vite preview` serve index.html for this path (SPA fallback).
const ParticleDemo = lazy(() => import("./pages/ParticleDemo.jsx"));
const isParticleDemo =
  typeof window !== "undefined" &&
  window.location.pathname.replace(/\/+$/, "") === "/particle-demo";

createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    {isParticleDemo ? (
      <Suspense fallback={null}>
        <ParticleDemo />
      </Suspense>
    ) : (
      <App />
    )}
  </React.StrictMode>,
);
