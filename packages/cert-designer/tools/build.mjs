import { copyFileSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { EOL } from "node:os";

const path = (name) => new URL("../" + name, import.meta.url);
const read = (name) =>
  readFileSync(path(name), "utf8").replaceAll("\r\n", "\n");
function write(name, source) {
  writeFileSync(path(name), source.replaceAll("\n", EOL));
  console.log("Generated", name);
}

// Vite may relocate prebundled dependencies. Embed images before joining modules.
function embedImages(source) {
  const image =
    /new URL\('\.\.\/assets\/([\w.-]+\.(png|jpg))', import\.meta\.url\)\.href/g;
  const assets = new Set();
  const result = source.replace(image, (_, name, ext) => {
    assets.add(name);
    const data = readFileSync(path("assets/" + name)).toString("base64");
    return (
      "'data:image/" + (ext === "jpg" ? "jpeg" : ext) + ";base64," + data + "'"
    );
  });
  if (assets.size !== 6 || result.includes("../assets/")) {
    throw new Error("Expected six embedded certificate images");
  }
  return result;
}

// The four source modules use single-line imports and named exports.
function flatten(source) {
  const code = source
    .split("\n")
    .filter((line) => !/^(import |export \{)/.test(line))
    .join("\n")
    .replace(/^export (?=const |function |class )/gm, "")
    .replace(/^export default .*;$/gm, "");
  if (/^\s*(import|export)\s/m.test(code))
    throw new Error("Unsupported module syntax");
  return code;
}

const core = embedImages(read("src/core.js"));
const editor = read("src/editor.js");
const index = read("src/index.js");
const parts = [core, editor, index].map(flatten);

function buildDemo() {
  const demo = read("demo.html");
  const entry =
    "import { createCertDesigner, DEFAULT_TEMPLATE } from './src/index.js';";
  if (!demo.includes(entry)) throw new Error("Missing demo entry");
  const library = parts
    .map((s, i) => (i ? s.replace(/\n$/, "") : s))
    .join("\n");
  write(
    "demo-single.html",
    demo.replace(entry, () => library),
  );
}

function buildDist() {
  mkdirSync(path("dist"), { recursive: true });
  write("dist/core.js", core);
  copyFileSync(path("src/editor.js"), path("dist/editor.js"));
  const body = parts.map((s) => s.replace(/\n$/, "")).join("\n");
  const { version } = JSON.parse(read("package.json"));
  const banner = `/* cert-designer ${version} | 纯 JS 证书设计器，零依赖 */\n`;
  const names = [
    "SCHEMA_VERSION",
    "TEMPLATE_WIDTH",
    "TEMPLATE_HEIGHT",
    "DEFAULT_TEMPLATE",
    "migrateTemplate",
    "fieldText",
    "isFieldVisible",
    "createCertRenderer",
    "attachCertEditor",
    "openCertEditorModal",
    "createCertDesigner",
    "DhCreateCertDesigner",
  ];
  write(
    "dist/cert-designer.esm.js",
    banner + body + `\nexport { ${names.join(", ")} };\n`,
  );
  const vue = read("src/vue.js");
  const vueImport = vue.match(/^import .* from 'vue';$/m)?.[0];
  if (!vueImport) throw new Error("Missing Vue import");
  write(
    "dist/cert-designer.vue.esm.js",
    banner +
      vueImport +
      "\n" +
      body +
      "\n" +
      flatten(vue.replace(/\n$/, "")) +
      "\nexport { CertDesigner, DhCertDesigner };\nexport default DhCertDesigner;\n",
  );
  const umd =
    banner +
    `(function (global, factory) {
  typeof exports === "object" && typeof module !== "undefined" ? factory(exports) :
  typeof define === "function" && define.amd ? define(["exports"], factory) :
  (global = global || self, factory(global.CertDesigner = {}));
})(this, function (exports) {
"use strict";
${body}
${names.map((name) => `exports.${name} = ${name};`).join("\n")}
});
`;
  write("dist/cert-designer.umd.js", umd);
  write("dist/cert-designer.cjs", umd);
}

if (process.argv.includes("--demo")) buildDemo();
else buildDist();
