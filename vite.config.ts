import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { marked } from "marked";
import { defineConfig, type Plugin } from "vite";
import { parse } from "yaml";
import { normalizeUnit } from "./src/content-schema.ts";
import type { Exercise, Unit } from "./src/types.ts";

marked.use({ gfm: true, breaks: false });
const mdBlock = (s: string) => marked.parse(s, { async: false }) as string;
const mdInline = (s: string) => marked.parseInline(s, { async: false }) as string;

function prerenderMarkdown(unit: Unit): Unit {
  return {
    ...unit,
    summary: mdBlock(unit.summary),
    examples: unit.examples.map((ex) => (ex.note ? { ...ex, note: mdBlock(ex.note) } : ex)),
    exercises: unit.exercises.map((e) => ({
      ...e,
      prompt: mdBlock(e.prompt),
      hints: e.hints.map(mdBlock),
      ...(e.explain ? { explain: mdBlock(e.explain) } : {}),
      ...(e.parts
        ? {
            parts: e.parts.map((p) => {
              if ("choice" in p) return { ...p, choice: mdInline(p.choice), options: p.options.map(mdInline) };
              if ("blank" in p) return { ...p, blank: mdInline(p.blank) };
              return p;
            }),
          }
        : {}),
    })),
  };
}

const UNIT_ORDER = ["u1", "u2", "u3", "u4", "u5a", "u5b", "u5c", "u6", "u7", "u8", "u9"];
const MANIFEST_ID = "virtual:unit-manifest";
const RESOLVED_MANIFEST_ID = "\0" + MANIFEST_ID;

const GROUPS: ((e: Exercise) => boolean)[] = [
  (e) => e.kind === "drill" && !e.combined,
  (e) => e.kind === "predict-output",
  (e) => e.kind === "quiz",
  (e) => e.kind === "fix-the-bug",
  (e) => !!e.combined,
  (e) => e.kind === "mini-project" && !e.combined,
];

function orderedExercises(unit: Unit): Exercise[] {
  return GROUPS.flatMap((test) => unit.exercises.filter(test).sort((a, b) => a.difficulty - b.difficulty));
}

// content/*.yaml → typed Unit modules + lightweight manifest for Home/routing.
function unitYaml(): Plugin {
  return {
    name: "unit-yaml",
    resolveId(id) {
      if (id === MANIFEST_ID) return RESOLVED_MANIFEST_ID;
      return null;
    },
    load(id) {
      if (id !== RESOLVED_MANIFEST_ID) return null;
      const manifest = UNIT_ORDER.map((uid) => {
        const filePath = resolve("content", `${uid}.yaml`);
        this.addWatchFile(filePath);
        const unit = normalizeUnit(parse(readFileSync(filePath, "utf8")), `${uid}.yaml`);
        return {
          id: unit.id,
          number: unit.number,
          title: unit.title,
          short: unit.short,
          exercises: orderedExercises(unit).map((e) => ({ id: e.id, title: e.title })),
        };
      });
      return `export default ${JSON.stringify(manifest)};`;
    },
    transform(code, id) {
      if (!id.endsWith(".yaml")) return null;
      const unit = prerenderMarkdown(normalizeUnit(parse(code), id.split("/").pop()!));
      return { code: `export default ${JSON.stringify(unit)};`, map: null };
    },
  };
}

function previewRootRedirect(base: string): Plugin {
  return {
    name: "preview-root-redirect",
    configurePreviewServer(server) {
      if (base === "/") return;
      server.middlewares.use((req, res, next) => {
        if (req.url === "/" || req.url === "/index.html") {
          res.statusCode = 302;
          res.setHeader("Location", base);
          res.end();
          return;
        }
        next();
      });
    },
  };
}

export default defineConfig(({ command, isPreview }) => {
  const base = command === "build" || isPreview ? "/learn-python/" : "/";
  return {
    base,
    plugins: [unitYaml(), previewRootRedirect(base)],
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
  };
});
