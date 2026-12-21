import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

export default defineConfig({
  plugins: [react(), tailwindcss()],
  // Relative asset URLs so the build works from any sub-path.
  base: "./",
  // cubing.js spawns its own module workers; pre-bundling breaks their URLs.
  optimizeDeps: { exclude: ["cubing"] },
  worker: { format: "es" },
  build: {
    target: "es2022",
    chunkSizeWarningLimit: 1500,
    // Preload hints make Vite wrap dynamic imports in a helper that touches `document`,
    // which breaks cubing.js' scramble worker. Chunks are small and HTTP/2 handles the rest.
    modulePreload: false,
    rollupOptions: {
      output: {
        // Keep bundler helpers out of the app entry: cubing.js workers import them,
        // and must not evaluate app code (which touches `document`).
        manualChunks(id: string) {
          if (id.includes("vite/preload-helper") || id.includes("rolldown:runtime") || id.includes("\0rolldown")) return "runtime";
          if (id.includes("node_modules/cubing")) return undefined;
          if (id.includes("node_modules/react") || id.includes("node_modules/scheduler")) return "react";
        },
      },
    },
  },
  test: { environment: "node" },
} as any);
