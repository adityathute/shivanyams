import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
const lock = JSON.parse(fs.readFileSync("package-lock.json", "utf8"));
const packageDir = path.resolve(process.cwd(), "../shivanya-sdk");
const packages = ["shivanya-ai", "shivanya-auth", "shivanya-core", "shivanya-i18n", "shivanya-shell", "shivanya-ui"];

for (const name of packages) {
  const entry = lock.packages?.[`node_modules/${name}`];
  if (!entry) throw new Error(`Missing lockfile entry for ${name}`);
  const tarballPath = path.join(packageDir, `${name}-${entry.version}.tgz`);
  if (!fs.existsSync(tarballPath)) throw new Error(`Missing generated SDK tarball: ${tarballPath}`);
  const digest = crypto.createHash("sha512").update(fs.readFileSync(tarballPath)).digest("base64");
  entry.integrity = `sha512-${digest}`;
}
fs.writeFileSync("package-lock.json", `${JSON.stringify(lock, null, 2)}\n`);
