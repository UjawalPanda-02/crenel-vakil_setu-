import { cpSync, mkdirSync } from "node:fs";
mkdirSync("public/pdfjs", { recursive: true });
for (const path of [
  "build/pdf.worker.min.mjs",
  "cmaps",
  "standard_fonts",
  "wasm",
  "iccs",
  "LICENSE",
]) {
  cpSync("node_modules/pdfjs-dist/" + path, "public/pdfjs/" + path, {
    recursive: true,
  });
}
