import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { VitePWA } from "vite-plugin-pwa";

export default defineConfig({
  // GitHub Pages serves the app from /porashona-webapp/; locally it is "/"
  base: process.env.BASE_PATH ?? "/",
  // shown in the profile menu, so anyone can tell which version they have
  define: { __BUILD__: JSON.stringify(`${new Date().toISOString().slice(0, 16).replace("T", " ")} · ${(process.env.GITHUB_SHA ?? "local").slice(0, 7)}`) },
  // Local AI tutor pilot: with VITE_LOCAL_TUTOR=/local-tutor, the dev server passes AI questions
  // to the bridge on this PC (local-tutor/bridge.mjs). Does nothing for the public builds.
  server: {
    proxy: {
      "/local-tutor": {
        target: "http://127.0.0.1:8787",
        rewrite: (p) => p.replace(/^\/local-tutor/, ""),
        configure: (proxy) => proxy.on("proxyReq", (req) => req.removeHeader("origin")),
      },
    },
  },
  plugins: [
    react(),
    VitePWA({
      registerType: "autoUpdate",
      includeAssets: ["icon-192.png", "apple-touch-icon.png"],
      manifest: {
        name: "টং · Tong",
        short_name: "টং",
        description: "Chat with your class and teachers, study in groups, and ask an AI tutor.",
        lang: "bn",
        start_url: ".",
        scope: ".",
        display: "standalone",
        background_color: "#E9E2D2",
        theme_color: "#2457A8",
        icons: [
          { src: "icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
          { src: "icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
          { src: "icon-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
        ],
      },
      workbox: {
        // App shell and fonts are cached so the app opens offline.
        globPatterns: ["**/*.{js,css,html,svg,woff2}"],
        // the local tutor's sign-in pages (local-tutor/gateway.mjs) must reach the server
        navigateFallbackDenylist: [/^\/__/],
        // Scenery is cached the first time it is seen, so installing stays light on data.
        runtimeCaching: [{ urlPattern: /\.webp$/, handler: "CacheFirst", options: { cacheName: "scenery", expiration: { maxEntries: 20 } } }],
      },
    }),
  ],
});
