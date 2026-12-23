import test from "node:test";
import assert from "node:assert/strict";
import { curveOffsetX, forkFor, runRules } from "../src/engine/rules";
import { layout } from "../src/engine/collectibles";

test("Explore never loses energy; Challenge stops on the third unprotected hit", () => {
  const run = runRules();
  for (let i = 0; i < 8; i++) assert.equal(run.hit(), "gentle");
  assert.equal(run.status().energy, 3);
  run.reset("challenge");
  assert.equal(run.hit(), "heart");
  assert.equal(run.hit(), "ignored");
  run.step(1.3);
  assert.equal(run.hit(), "heart");
  run.step(1.3);
  assert.equal(run.hit(), "pit");
  assert.equal(run.ended, true);
  assert.equal(run.hit(), "ignored");
  run.reset("challenge");
  assert.equal(run.status().energy, 3);
});

test("Power-ups expire on active time; shield takes one hit and milk caps at three hearts", () => {
  const run = runRules();
  run.reset("challenge");
  run.collect("magnet");
  run.collect("rocket");
  run.collect("shield");
  assert.equal(run.hit(), "ignored");
  run.step(3);
  assert.equal(run.status().magnet, 3);
  assert.equal(run.hit(), "shield");
  assert.equal(run.hit(), "heart");
  run.collect("heart");
  run.collect("heart");
  assert.equal(run.status().energy, 3);
  run.step(3);
  assert.equal(run.magnet, false);
});

test("Clean streak grows to four and damage resets it without erasing best streak", () => {
  const run = runRules();
  run.reset("challenge");
  assert.deepEqual(
    Array.from({ length: 6 }, () => run.answer(true)),
    [1, 2, 3, 4, 4, 4],
  );
  run.hit();
  assert.equal(run.status().streak, 0);
  assert.equal(run.status().best, 6);
});

test("Curves are continuous; each fork gives a distinct target and each arc has a safe lane", () => {
  for (let distance = 0; distance < 500; distance++) {
    assert.equal(curveOffsetX(distance, 0), 0);
    assert.ok(
      Math.abs(curveOffsetX(distance, 22) - curveOffsetX(distance + 0.01, 22)) <
        0.02,
    );
  }
  for (let round = 0; round < 8; round++) {
    assert.equal(forkFor(round, false), null);
    const fork = forkFor(round, true);
    if (fork) assert.notEqual(fork.hazard, fork.target);
    for (let lane = 0; lane < 3; lane++) {
      const obstacles = layout(round, lane).filter((item) =>
        ["cloud", "jelly", "barrier"].includes(item.kind),
      );
      assert.ok(obstacles.length <= 1);
    }
  }
});
