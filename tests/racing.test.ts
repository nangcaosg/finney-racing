import test from "node:test";
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { load, words } from "../src/data";
import { packs } from "../src/data/topics";
import { match } from "../src/speech";
import { reward } from "../src/engine";
const gate = ["cat", "bat", "dog"].map((en, i) => ({
  en,
  aliases: i ? ["shared"] : ["kitty"],
}));
test("alias and edits", () => {
  for (const s of ["kitty", "Kitty!", "kity", "kittty", "kitti"])
    assert.equal(match(s, gate), 0);
});
test("reject ties and silence", () => {
  for (const s of ["hat", "shared", "", "xyz"])
    assert.equal(match(s, gate), null);
  assert.equal(match("bat", gate), 1);
});
test("assets and packs", () => {
  assert.equal(words.length, 203);
  assert.equal(packs.length, 17);
  assert.equal(new Set(packs.flatMap((p) => p.words)).size, 203);
  for (const w of words)
    for (const file of [w.img, w.audio]) assert.ok(existsSync("public" + file));
  assert.throws(() => load([words[0]], {}));
});
test("turbo boundaries", () =>
  assert.deepEqual(
    [1.49, 1.5, 3, 3.01].map((t) => reward(t).stars),
    [3, 2, 2, 1],
  ));
