import { defineConfig } from "vitest/config";
export default defineConfig({
  base: "./",
  optimizeDeps: { include: ["lil-gui", "stats.js"] },
  test: { include: ["tests/*.test.ts"] },
  // The compat package carries its own WASM. Cache it independently of game edits.
  build: {
    rolldownOptions: {
      output: {
        codeSplitting: {
          groups: [
            { name: "rapier", test: /@dimforge/ },
            { name: "three", test: /node_modules[\\/]three[\\/]/ },
          ],
        },
      },
    },
  },
});
