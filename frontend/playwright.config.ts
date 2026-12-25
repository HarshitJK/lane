import { defineConfig } from "@playwright/test";
export default defineConfig({
  testMatch: "**/*.spec.ts",
  use: { channel: "chrome", baseURL: "http://127.0.0.1:5181" },
  webServer: [
    {
      command:
        "npm run dev -- --host 127.0.0.1 --mode e2e --port 5181 --strictPort",
      env: { VITE_MOCK: "true" },
      port: 5181,
    },
    {
      command:
        "npm exec vite -- preview --host 127.0.0.1 --port 4181 --strictPort",
      port: 4181,
    },
  ],
});
