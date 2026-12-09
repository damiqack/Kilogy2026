import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
  // Public site: npm run dev → 5173. Staff admin: npm run dev:admin → 5174.
  server: { port: 5173, strictPort: true },
});
