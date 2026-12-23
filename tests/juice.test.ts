import test from "node:test";
import assert from "node:assert/strict";
import { layout } from "../src/engine/collectibles";
import { juice } from "../src/engine/juice";
test("three to five stars per arc, clear reward path and spare lane", () => {
  for (let i = 0; i < 7; i++)
    for (let lane = 0; lane < 3; lane++) {
      const items = layout(i, lane),
        stars = items.filter((x) => x.kind === "star");
      assert.ok(stars.length >= 3 && stars.length <= 5);
      assert.ok(items.every((x) => x.lane >= 0 && x.lane < 3 && x.at < 3));
      assert.ok(new Set(items.map((x) => x.lane)).size < 3);
      assert.ok(
        items
          .filter((x) => x.kind === "cloud")
          .every((x) => x.lane !== stars[0].lane),
      );
    }
});
test("rewards are single-use, cloud slows for 600ms, no points lost", () => {
  const el = {
    style: {},
    append() {},
    querySelector() {
      return el;
    },
    animate() {},
  };
  Object.assign(globalThis, {
    document: { createElement: () => ({ ...el }) },
    ResizeObserver: class {
      observe() {}
      disconnect() {}
    },
  });
  const events: string[] = [];
  let stars = 0,
    done = 0,
    slow = 0;
  const fx = juice(
    el as any,
    el as any,
    undefined,
    { effect: (name: string) => events.push(name) } as any,
    (n) => (stars += n),
    () => 0,
  );
  for (const lane of [1, 0]) {
    fx.start(1, 0, () => done++);
    for (let i = 0; i < 240; i++) {
      if (fx.step(1 / 60, lane) === 0.75) slow++;
    }
    assert.equal(stars, 9);
  }
  assert.equal(done, 2);
  assert.equal(events.filter((n) => n === "boing").length, 1);
  assert.ok(Math.abs(slow - 36) <= 1);
  fx.dispose();
});
