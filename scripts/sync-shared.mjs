// Copia shared/ dentro de cada app para que cada proyecto de Vercel sea autocontenido.
import { cpSync, rmSync, mkdirSync, readdirSync, statSync, unlinkSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const apps = ["paymex-fx-shield", "paymex-risk-treasury", "paymex-dynamic"];

function removeTests(dir) {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) removeTests(p);
    else if (name.endsWith(".test.ts")) unlinkSync(p);
  }
}

for (const app of apps) {
  const dest = join(root, "apps", app, "src", "shared");
  rmSync(dest, { recursive: true, force: true });
  mkdirSync(dest, { recursive: true });
  cpSync(join(root, "shared", "lib"), join(dest, "lib"), { recursive: true });
  cpSync(join(root, "shared", "components"), join(dest, "components"), { recursive: true });
  removeTests(dest);
}
console.log("shared/ sincronizado en las 3 apps");
