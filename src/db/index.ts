import { openDB } from "idb";
const db = openDB("FinneyRacingDB", 1, {
  upgrade(d) {
    for (const name of [
      "word_packs",
      "word_mastery",
      "race_sessions",
      "vehicles",
      "settings",
    ]) {
      const s = d.createObjectStore(name, { keyPath: "id" });
      const keys: Record<string, string[]> = {
        word_mastery: ["packId", "accuracy", "lastSeenAt"],
        race_sessions: ["packId", "createdAt", "controlMode"],
      };
      for (const key of keys[name] ?? []) s.createIndex(key, key);
    }
  },
});
export async function save(
  store: string,
  row: { id: string; [key: string]: unknown },
) {
  try {
    await (await db).put(store, row);
  } catch {
    /* Storage may be disabled. */
  }
}
export async function practice(id: string, packId: string, hit: boolean) {
  try {
    const tx = (await db).transaction("word_mastery", "readwrite");
    const old = await tx.store.get(id);
    const attempts = (old?.attempts ?? 0) + 1,
      correct = (old?.correct ?? 0) + Number(hit);
    await tx.store.put({
      id,
      packId,
      attempts,
      correct,
      accuracy: correct / attempts,
      lastSeenAt: Date.now(),
    });
    await tx.done;
  } catch {}
}

export async function weeklyCount() {
  try {
    return await (
      await db
    ).countFromIndex(
      "word_mastery",
      "lastSeenAt",
      IDBKeyRange.bound(Date.now() - 7 * 86400000, Date.now()),
    );
  } catch {
    return null;
  }
}

export async function savedDifficulty(): Promise<"explore" | "challenge"> {
  try {
    const row = await (await db).get("settings", "difficulty");
    return row?.mode === "challenge" ? "challenge" : "explore";
  } catch {
    return "explore";
  }
}

import type { AgeLevel } from "../data/topics";

export async function savedAge(): Promise<AgeLevel | null> {
  try {
    const row = await (await db).get("settings", "age");
    return row?.level === 1 || row?.level === 2 || row?.level === 3
      ? row.level
      : null;
  } catch {
    return null;
  }
}

const familyStores = ["settings", "word_mastery", "race_sessions"] as const;

export async function familyData() {
  const tx = (await db).transaction(familyStores);
  const [settings, words, races] = await Promise.all(
    familyStores.map((store) => tx.objectStore(store).getAll()),
  );
  await tx.done;
  return { settings, words, races };
}

export async function resetFamilyData() {
  const tx = (await db).transaction(familyStores, "readwrite");
  await Promise.all(familyStores.map((store) => tx.objectStore(store).clear()));
  await tx.done;
}
