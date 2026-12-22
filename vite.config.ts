import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { VitePWA } from "vite-plugin-pwa";

export default defineConfig({
  // GitHub Pages serves the app from /porashona-webapp/; locally it is "/"
  base: process.env.BASE_PATH ?? "/",
  plugins: [
    react(),
    VitePWA({
      registerType: "autoUpdate",
      includeAssets: ["icon-192.png", "apple-touch-icon.png"],
      manifest: {
        name: "PoraShona",
        short_name: "PoraShona",
        description: "Chat with your class and teachers, study in groups, and ask an AI tutor.",
        lang: "bn",
        start_url: ".",
        scope: ".",
        display: "standalone",
        background_color: "#DEDBD8",
        theme_color: "#121111",
        icons: [
          { src: "icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
          { src: "icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
          { src: "icon-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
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
