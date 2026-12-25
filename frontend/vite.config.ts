import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwind from "@tailwindcss/vite";
export default defineConfig(({ mode }) => ({
  cacheDir: mode === "e2e" ? "node_modules/.vite-e2e" : undefined,
  plugins: [react(), tailwind()],
}));
