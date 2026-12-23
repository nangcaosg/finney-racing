import raw from "./words.json";
import voice from "./racing_voice_map.json";
interface Entry {
  aliases: string[];
  syllableCount: number;
  difficulty: string;
}
export function load(rows: typeof raw, map: Record<string, Entry>) {
  const seen = new Set<string>();
  return rows.map((w) => {
    const m = map[w.id];
    if (
      !w.id ||
      seen.has(w.id) ||
      !w.topicId ||
      !w.en.trim() ||
      !w.vi ||
      !w.img.endsWith(".webp") ||
      !w.audio.endsWith(".mp3") ||
      !m ||
      !Array.isArray(m.aliases) ||
      !m.aliases.every((x) => typeof x === "string" && x.trim()) ||
      !Number.isInteger(m.syllableCount) ||
      m.syllableCount < 1 ||
      !["easy", "medium"].includes(m.difficulty)
    )
      throw Error("Invalid word " + w.id);
    seen.add(w.id);
    return { ...w, ...m };
  });
}
export const words = load(raw, voice);
