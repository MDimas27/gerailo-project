import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { fileURLToPath, URL } from "node:url";
import { defineConfig } from "vite";
import { VitePWA } from "vite-plugin-pwa";

export default defineConfig({
  // Monorepo: VITE_* publik dibaca dari .env di root repo, bukan apps/web.
  envDir: "../../",
  plugins: [
    react(),
    tailwindcss(),
    VitePWA({
      registerType: "autoUpdate",
      devOptions: {
        enabled: true,
      },
      workbox: {
        globPatterns: ["**/*.{js,css,html,ico,png,svg,webmanifest}"],
        globIgnores: ["icons/icon-*.png", "manifest.webmanifest"],
        // M8/rules 00 §13: halaman pembeli publik /t/* TIDAK dilayani cache SW
        // supaya status pesanan selalu terbaru dari server.
        navigateFallback: "index.html",
        navigateFallbackDenylist: [/^\/t\//],
      },
      manifest: {
        name: "Gerailo",
        short_name: "Gerailo",
        description: "Catat order WhatsApp jadi pembukuan usaha.",
        lang: "id",
        start_url: "/",
        scope: "/",
        display: "standalone",
        background_color: "#F7F8FA",
        theme_color: "#0F766E",
        icons: [
          {
            src: "/icons/icon-192.png",
            sizes: "192x192",
            type: "image/png",
            purpose: "any",
          },
          {
            src: "/icons/icon-512.png",
            sizes: "512x512",
            type: "image/png",
            purpose: "any",
          },
          {
            src: "/icons/icon-maskable-192.png",
            sizes: "192x192",
            type: "image/png",
            purpose: "maskable",
          },
          {
            src: "/icons/icon-maskable-512.png",
            sizes: "512x512",
            type: "image/png",
            purpose: "maskable",
          },
        ],
        share_target: {
          action: "/share",
          method: "GET",
          params: {
            title: "title",
            text: "text",
            url: "url",
          },
        },
      },
    }),
  ],
  resolve: {
    alias: {
      "@": fileURLToPath(new URL("./src", import.meta.url)),
    },
  },
});
