import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { VitePWA } from "vite-plugin-pwa";

export default defineConfig({
  plugins: [
    react(),
    VitePWA({
      registerType: "autoUpdate",
      includeAssets: ["icon.svg"],
      manifest: {
        name: "PoraShona — study together",
        short_name: "PoraShona",
        description: "Chat, study together, share notes and get help.",
        lang: "bn",
        start_url: "/",
        display: "standalone",
        background_color: "#E8E3DA",
        theme_color: "#1C1917",
        icons: [
          { src: "icon.svg", sizes: "any", type: "image/svg+xml", purpose: "any" },
        ],
      },
      workbox: {
        // App shell and fonts are cached so the app opens offline.
        globPatterns: ["**/*.{js,css,html,svg,woff2}"],
        // Scenery is cached the first time it is seen, so installing stays light on data.
        runtimeCaching: [{ urlPattern: /\.webp$/, handler: "CacheFirst", options: { cacheName: "scenery", expiration: { maxEntries: 20 } } }],
      },
    }),
  ],
});
