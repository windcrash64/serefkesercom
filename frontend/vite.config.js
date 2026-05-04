import { defineConfig, loadEnv } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), "");
  return {
    plugins: [react()],
    build: { outDir: "dist", sourcemap: false, target: "es2020" },
    server: {
      port: Number(env.VITE_DEV_PORT || 5173),
      proxy: env.VITE_API_BASE_URL ? undefined : {
        "/api": env.VITE_DEV_API_PROXY || "http://localhost:8787",
        "/static": env.VITE_DEV_API_PROXY || "http://localhost:8787"
      }
    },
    preview: { port: Number(env.VITE_PREVIEW_PORT || 4173) }
  };
});
