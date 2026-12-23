import { readdirSync, writeFileSync } from "node:fs";
const files = readdirSync("dist", { recursive: true, withFileTypes: true })
  .filter((f) => f.isFile() && f.name !== "sw.js")
  .map((f) =>
    (f.parentPath + "/" + f.name).replaceAll("\\", "/").replace(/^dist/, ""),
  )
  .map((path) => (path === "/index.html" ? "/" : path));
writeFileSync(
  "dist/sw.js",
  `
const name='finney-racing-${Date.now()}'
self.oninstall=e=>e.waitUntil(caches.open(name).then(c=>c.addAll(${JSON.stringify(files)})).then(()=>self.skipWaiting()))
self.onactivate=e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('finney-racing-')&&k!==name).map(k=>caches.delete(k)))).then(()=>clients.claim()))
self.onfetch = (event) => {
  const request = event.request;
  const url = new URL(request.url);
  if (request.method !== 'GET' || url.origin !== location.origin) return;

  event.respondWith(caches.open(name).then(async (cache) => {
    const key = url.pathname === '/index.html' ? '/' : url.pathname;
    const response = await cache.match(key);
    // A cached redirect-followed response cannot satisfy a manual redirect request.
    if (response && (!response.redirected || request.redirect === 'follow')) {
      return response;
    }
    return fetch(request);
  }));
};
`,
);
