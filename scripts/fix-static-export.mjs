/**
 * Nachbearbeitung des statischen Exports für GitHub Pages.
 *
 * Next.js 16 legt die Segment-Prefetch-Dateien verschachtelt ab
 * (z. B. abende/__next.abende/__PAGE__.txt), der Client fordert sie bei der
 * Navigation aber "flach" an (abende/__next.abende.__PAGE__.txt). Ohne Server-Rewrites
 * (GitHub Pages hat keine) ergibt das 404 und leere Seiten nach Klicks.
 * Dieses Skript legt zu jeder verschachtelten Datei die flache Kopie an.
 */
import { copyFile, readdir, stat } from "node:fs/promises";
import path from "node:path";

const OUT = path.resolve("out");
let copied = 0;

async function walkSegmentDir(dir, flatPrefix) {
  for (const entry of await readdir(dir)) {
    const full = path.join(dir, entry);
    const flat = `${flatPrefix}.${entry}`;
    if ((await stat(full)).isDirectory()) {
      await walkSegmentDir(full, flat);
    } else {
      await copyFile(full, flat);
      copied++;
    }
  }
}

async function walk(dir) {
  for (const entry of await readdir(dir)) {
    const full = path.join(dir, entry);
    if (!(await stat(full)).isDirectory()) continue;
    if (entry.startsWith("__next.")) await walkSegmentDir(full, full);
    else if (entry !== "_next") await walk(full);
  }
}

await walk(OUT);
console.log(`fix-static-export: ${copied} Segment-Dateien flach kopiert.`);
