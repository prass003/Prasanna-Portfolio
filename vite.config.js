import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
// Proxy keeps the API same-origin in dev, so no CORS surprises
export default defineConfig({ plugins: [react()], server: { proxy: { "/api": "http://localhost:5000" } } });
