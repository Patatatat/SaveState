import path from "path";
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

/**
 * GitHub Pages serves this repository at https://Patatatat.github.io/SaveState/
 * Production builds default to base "/SaveState/" (overrideable via VITE_BASE_PATH),
 * while local `vite` dev uses "/" for convenience.
 */
export default defineConfig(({ command }) => {
  const base =
    process.env.VITE_BASE_PATH ||
    (command === "build" ? "/SaveState/" : "/");

  return {
    base,
    plugins: [react(), tailwindcss()],
    resolve: {
      alias: {
        "@": path.resolve(__dirname, "./src"),
      },
    },
    build: {
      outDir: "dist",
      sourcemap: false,
    },
  };
});
