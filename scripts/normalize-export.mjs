// The static router requests dot-separated segment names. Some Windows
// builds leave nested __PAGE__.txt files under the __next.<route> directory.
import { copyFileSync, existsSync, readdirSync } from "node:fs";
import { join, sep } from "node:path";

if (existsSync("out")) {
  for (const file of readdirSync("out", { recursive: true })) {
    const fileStr = String(file);
    if (!fileStr.endsWith(sep + "__PAGE__.txt")) continue;
    const parts = fileStr.split(sep);
    const start = parts.findIndex((part) => part.startsWith("__next."));
    if (start < 0) continue;
    const target = join("out", ...parts.slice(0, start), parts.slice(start).join("."));
    if (!existsSync(target)) copyFileSync(join("out", fileStr), target);
  }
}
