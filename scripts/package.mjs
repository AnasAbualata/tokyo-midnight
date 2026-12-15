import { build } from "vite";
import fs from "node:fs";
import { createHash } from "node:crypto";
const read = (p) => fs.readFileSync(p, "utf8");
const files = fs
  .readdirSync("dist", { recursive: true })
  .filter((p) => fs.statSync("dist/" + p).isFile())
  .map((p) => p.replaceAll("\\", "/"));
const version = createHash("sha256")
  .update(files.map((p) => read("dist/" + p)).join(""))
  .digest("hex")
  .slice(0, 16);
fs.writeFileSync(
  "dist/sw.js",
  "const version='tm-" +
    version +
    "', files=" +
    JSON.stringify(files) +
    ";\n" +
    read("scripts/worker.js"),
);
// Build an independent offline HTML file with no module or font requests.
const result = await build({
  configFile: false,
  base: "./",
  publicDir: false,
  build: {
    write: false,
    assetsInlineLimit: Infinity,
    rolldownOptions: { input: "src/main.ts", output: { codeSplitting: false } },
  },
});
const chunk = result.output.find((f) => f.type === "chunk");
const css = result.output.find((f) => f.fileName.endsWith(".css"));
if (chunk.imports.length || chunk.dynamicImports.length)
  throw Error("Unexpected external modules");
const notices = files
  .filter((f) => f.startsWith("assets/licenses/"))
  .map((p) => read("dist/" + p))
  .join("\n");
const html = read("index.html")
  .replace(/<link rel="(manifest|apple-touch-icon)"[^>]*>/g, "")
  .replace(
    /<script type="module"[^]*?<\/script>/,
    () =>
      "<style>" +
      css.source +
      '</style><script type="module">' +
      chunk.code.replace(/<\/script/gi, "<\\/script") +
      "</script><template>" +
      notices.replaceAll("&", "&amp;").replaceAll("<", "&lt;") +
      "</template>",
  );
fs.writeFileSync("dist/Tokyo-Midnight.html", html);
