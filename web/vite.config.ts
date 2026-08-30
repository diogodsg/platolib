import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import { fileURLToPath } from "node:url";

export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: {
      "@shared": fileURLToPath(new URL("../src/shared", import.meta.url)),
    },
  },
  server: {
    port: 5177,
    proxy: {
      "/api": { target: "http://localhost:5178", changeOrigin: true },
    },
  },
  build: { outDir: "dist", emptyOutDir: true },
});
