import { cp, lstat, mkdir, readFile, readdir, writeFile } from "node:fs/promises";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

// Import only the built game's visitor assets. Review exports are private.
const base = "/explore-3d/";
const dirs = ["assets", "avatar", "fonts", "licenses", "materials", "media"];
const files = ["index.html", "favicon.svg"];
if (!process.argv[2]) throw new Error("Provide the Vite dist directory built with --base=/explore-3d/.");
const source = resolve(process.argv[2]);
const destination = fileURLToPath(new URL("../public/explore-3d", import.meta.url));
const index = await readFile(join(source, "index.html"), "utf8");
if (!index.includes('src="/explore-3d/assets/') || !index.includes('content="noindex,')) {
  throw new Error("Expected the versioned ORIGIN build with the isolated base and noindex metadata.");
}
for (const name of [...dirs, ...files]) {
  const info = await lstat(join(source, name));
  if (dirs.includes(name) ? !info.isDirectory() : !info.isFile()) throw new Error(`Unexpected asset: ${name}`);
}

// Vite rewrites its own imports, but not the game's literal runtime fetch
// paths or the inline preload injected after Vite transforms the HTML.
const relocate = (value) => value.replace(/(["'`])\/(assets|avatar|fonts|licenses|materials|media)\//g, `$1${base}$2/`);
await mkdir(destination); // Refuse to write over an existing snapshot.
for (const name of [...dirs, ...files]) await cp(join(source, name), join(destination, name), { recursive: true });
await writeFile(join(destination, "index.html"), relocate(index).replace(
  "https://freskim-qetaj-origin.enis-qetaj.chatgpt.site/media/",
  "https://enisqetaj.com/explore-3d/media/",
));
const assets = join(destination, "assets");
for (const name of await readdir(assets)) {
  if (!name.endsWith(".js") && !name.endsWith(".css")) continue;
  const path = join(assets, name);
  const content = await readFile(path, "utf8");
  const relocated = relocate(content);
  if (content !== relocated) await writeFile(path, relocated);
}
