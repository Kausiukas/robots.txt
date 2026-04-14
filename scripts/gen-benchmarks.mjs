import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const root = path.resolve(__dirname, "..");
const refDir = path.join(root, "reference");
const outFile = path.join(root, "benchmarks.generated.js");

const files = fs
  .readdirSync(refDir)
  .filter((f) => f.endsWith(".robots.txt"))
  .sort();

const items = files.map((f) => {
  const full = path.join(refDir, f);
  const text = fs.readFileSync(full, "utf8");

  const m = f.match(/^(.*?)-(\d{4}-\d{2}-\d{2})\.robots\.txt$/);
  const host = m ? m[1] : f.replace(/\.robots\.txt$/, "");
  const captured = m ? m[2] : "";

  const srcLine = text.split(/\r?\n/).find((l) => l.startsWith("# Snapshot source:"));
  const source = srcLine ? srcLine.replace("# Snapshot source:", "").trim() : `https://${host}/robots.txt`;

  const id =
    host
      .replace(/[^a-z0-9]+/gi, "_")
      .replace(/_+/g, "_")
      .replace(/^_|_$/g, "")
      .toLowerCase() + `__${captured}`;

  const label = `${host}${captured ? ` (${captured})` : ""}`;

  return { id, label, host, source, captured, text };
});

const banner = `// AUTO-GENERATED FILE — do not hand edit.\n// Source of truth: /reference/*.robots.txt\n// Generator: scripts/gen-benchmarks.mjs\n\n`;
const out = `${banner}window.MO_ROBOTS_BENCHMARKS = ${JSON.stringify(items, null, 2)};\n`;

fs.writeFileSync(outFile, out, "utf8");
console.log(`Wrote ${path.relative(root, outFile)} (${items.length} benchmarks)`);
