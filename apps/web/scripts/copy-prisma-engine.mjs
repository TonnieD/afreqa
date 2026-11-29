import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(__dirname, "../../..");
const srcDir = path.join(repoRoot, "packages/core/generated/prisma");
const destDir = path.join(repoRoot, "apps/web/generated/prisma");

fs.mkdirSync(destDir, { recursive: true });

for (const file of ["libquery_engine-rhel-openssl-3.0.x.so.node", "schema.prisma"]) {
  const src = path.join(srcDir, file);
  const dest = path.join(destDir, file);
  if (!fs.existsSync(src)) {
    throw new Error(`Missing Prisma artifact at ${src}. Run \`pnpm --filter @afreqa/core db:generate\` first.`);
  }
  fs.copyFileSync(src, dest);
}

console.log(`Copied rhel-openssl-3.0.x engine and schema.prisma to ${destDir}`);
