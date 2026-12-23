import { readFileSync, writeFileSync, mkdirSync, copyFileSync } from "node:fs";
const base = process.argv[2];
const rows = readFileSync(base + "/index.html", "utf8")
  .split("const WORDS_ALL = [")[1]
  .split("];")[0]
  .split("\n")
  .filter((x) => x.includes("topicId:"));
const map = {};
const words = rows.map((row) => {
  const { id, topicId, en, vi, img, audio, phonetic } = Object.fromEntries(
    [...row.matchAll(/(\w+):\s*"([^"]*)"/g)].map((m) => m.slice(1)),
  );
  for (const path of [img, audio]) {
    if (!/^assets\/(cards|audio)\/[\w-]+\.(webp|mp3)$/.test(path))
      throw Error(row);
    mkdirSync("public/" + path.split("/").slice(0, 2).join("/"), {
      recursive: true,
    });
    copyFileSync(base + "/" + path, "public/" + path);
  }
  const syllableCount = phonetic.split(/[. ]+/).length;
  map[id] = {
    aliases:
      {
        cat: ["kat", "cut", "at"],
        apple: ["aple"],
        two: ["too", "to"],
        sun: ["son"],
        one: ["won"],
      }[id] ?? [],
    syllableCount,
    difficulty: syllableCount === 1 ? "easy" : "medium",
  };
  return { id, topicId, en, vi, img: "/" + img, audio: "/" + audio };
});
console.log(words.length, new Set(words.map((w) => w.topicId)).size);
for (const [name, data] of Object.entries({ words, racing_voice_map: map }))
  writeFileSync("src/data/" + name + ".json", JSON.stringify(data, null, 2));
