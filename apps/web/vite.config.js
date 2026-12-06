import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

export default defineConfig({
  plugins: [react(), tailwindcss()],
  // the API already serves everything under /api/v1, so the proxy passes paths through unchanged
  server: { port: 5173, proxy: { "/api": "http://localhost:4000" } },
});
