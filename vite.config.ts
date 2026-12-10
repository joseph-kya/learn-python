import { defineConfig, type Plugin } from "vite";
import { parse } from "yaml";
import { normalizeUnit } from "./src/content-schema.ts";

// content/*.yaml → typed Unit modules.
function unitYaml(): Plugin {
  return {
    name: "unit-yaml",
    transform(code, id) {
      if (!id.endsWith(".yaml")) return null;
      const unit = normalizeUnit(parse(code), id.split("/").pop()!);
      return { code: `export default ${JSON.stringify(unit)};`, map: null };
    },
  };
}

export default defineConfig({
  base: "./",
  plugins: [unitYaml()],
  worker: { format: "es" },
  build: {
    target: "es2022",
    chunkSizeWarningLimit: 700,
    rollupOptions: {
      output: {
        manualChunks: (id) => (id.includes("node_modules/@codemirror") || id.includes("node_modules/@lezer") ? "codemirror" : undefined),
      },
    },
  },
  server: { port: 5173 },
});
