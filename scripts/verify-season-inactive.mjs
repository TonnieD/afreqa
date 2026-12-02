import fs from "node:fs";
import path from "node:path";

const expectActive = process.argv.includes("--expect-active");
const nextRoot = path.resolve("apps/web/.next");
const staticRoot = path.join(nextRoot, "static");
const htmlRoot = path.join(nextRoot, "server", "app");

const SEASONAL_TOKENS = [
  "christmas",
  "santa",
  "snowfall",
  "afq-seasonal-css",
  "afq-twinkle",
  "afq-snow-fall",
  "data-season",
];

function collectFiles(dir, predicate, out = []) {
  if (!fs.existsSync(dir)) return out;
  for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, ent.name);
    if (ent.isDirectory()) {
      collectFiles(full, predicate, out);
    } else if (predicate(full)) {
      out.push(full);
    }
  }
  return out;
}

const staticFiles = collectFiles(
  staticRoot,
  (f) => f.endsWith(".js") || f.endsWith(".css"),
);
const htmlFiles = collectFiles(htmlRoot, (f) => f.endsWith(".html"));
const filesToScan = [...htmlFiles, ...staticFiles];

if (filesToScan.length === 0) {
  console.error("No built .next/static or prerendered .html files found. Run build first.");
  process.exit(1);
}

const hits = [];
for (const filePath of filesToScan) {
  const content = fs.readFileSync(filePath, "utf8").toLowerCase();
  for (const token of SEASONAL_TOKENS) {
    if (content.includes(token)) {
      hits.push({
        file: path.relative(process.cwd(), filePath),
        token,
      });
    }
  }
}

console.log(
  `Scanned ${htmlFiles.length} prerendered HTML files and ${staticFiles.length} static CSS/JS files (${filesToScan.length} total).`,
);

if (expectActive) {
  if (hits.length === 0) {
    console.error("Expected seasonal tokens in active build, but found none.");
    process.exit(1);
  }
  console.log(`Active build check passed: found ${hits.length} seasonal token occurrences.`);
  for (const h of hits.slice(0, 10)) {
    console.log(`  - ${h.token} in ${h.file}`);
  }
} else {
  if (hits.length > 0) {
    console.error("Inactive build secrecy check FAILED! Found seasonal tokens:");
    for (const h of hits) {
      console.error(`  - ${h.token} in ${h.file}`);
    }
    process.exit(1);
  }
  console.log("Inactive build secrecy check passed: 0 seasonal tokens found.");
}
