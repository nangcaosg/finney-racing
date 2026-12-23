const fs = require("fs"),
  es = require("esbuild");
const html = fs.readFileSync("dist/index.html", "utf8");
const js = es.buildSync({
  entryPoints: ["dist" + html.match(/src="([^"]+)/)[1]],
  bundle: true,
  format: "iife",
  minify: true,
  write: false,
}).outputFiles[0].text;
const css = fs.readFileSync(
  "dist" + html.match(/stylesheet" crossorigin href="([^"]+)/)[1],
  "utf8",
);
const types = {
  webp: "image/webp",
  png: "image/png",
  svg: "image/svg+xml",
  mp3: "audio/mpeg",
  woff2: "font/woff2",
};
function inline(s) {
  return s.replace(
    /\/(?:assets\/cards\/|assets\/audio\/|finney\/)?[\w-]+\.(webp|mp3|woff2|png|svg)/g,
    (path, ext) =>
      fs.existsSync("public" + path)
        ? "data:" +
          types[ext] +
          ";base64," +
          fs.readFileSync("public" + path).toString("base64") +
          "#." +
          ext
        : path,
  );
}
fs.writeFileSync(
  "Finney-Racing.html",
  '<!doctype html><html lang="vi"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Finney Racing</title><style>' +
    inline(css) +
    '</style><div id="root"></div><script>' +
    inline(js).replaceAll("</script", "<\\/script") +
    "</script></html>",
);
