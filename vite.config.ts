import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";
import { VitePWA } from "vite-plugin-pwa";

// A GitHub Pages project site is served under the repository name; dev stays at the root.
// The manifest's start_url and scope and the service worker scope all follow `base`.
export default defineConfig(({ command, isPreview }) => ({
  base: command === "build" || isPreview ? "/division2-build-planner/" : "/",
  plugins: [
    react(),
    VitePWA({
      registerType: "autoUpdate",
      includeAssets: ["icon.svg"],
      workbox: { globPatterns: ["**/*.{js,css,html,svg,png,woff2}"] },
      manifest: {
        name: "Division 2 Build Planner",
        short_name: "Build Planner",
        description: "Gear, weapon, mod and augment totals with cap warnings and a DPS estimate. Unofficial fan tool.",
        display: "standalone",
        background_color: "#20241f",
        theme_color: "#20241f",
        icons: [
          { src: "icon-192.png", sizes: "192x192", type: "image/png" },
          { src: "icon-512.png", sizes: "512x512", type: "image/png" },
        ],
      },
    }),
  ],
}));
