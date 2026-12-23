import { readdirSync, writeFileSync } from "node:fs";
const files = readdirSync("dist", { recursive: true, withFileTypes: true })
  .filter((f) => f.isFile() && f.name !== "sw.js")
  .map((f) =>
    (f.parentPath + "/" + f.name).replaceAll("\\", "/").replace(/^dist/, ""),
  );
writeFileSync(
  "dist/sw.js",
  `
const name='finney-racing-${Date.now()}'
self.oninstall=e=>e.waitUntil(caches.open(name).then(c=>c.addAll(${JSON.stringify(files)})))
self.onactivate=e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('finney-racing-')&&k!==name).map(k=>caches.delete(k)))).then(()=>clients.claim()))
self.onfetch=e=>{const url=new URL(e.request.url);if(url.origin===location.origin)e.respondWith(caches.open(name).then(c=>c.match(url.pathname==='/'?'/index.html':url.pathname)).then(r=>r||Response.error()))}
`,
);
