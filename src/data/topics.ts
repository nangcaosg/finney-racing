import { words } from "./index";
const groups = [
  "food",
  "fruit vegetables",
  "drinks",
  "animals wild_animals bugs sea_animals",
  "family",
  "colors shapes",
  "home",
  "nature weather",
  "body feelings",
  "clothes",
  "vehicles places",
  "toys music sports hobbies",
  "numbers",
  "school classroom_commands",
  "actions daily_routine time_of_day",
  "jobs greetings",
  "describing_words where_things_are",
];
export const packs = groups.map((group, i) => ({
  id: String(i + 1),
  words: words.filter((w) => group.split(" ").includes(w.topicId)),
}));

import levels from "./age-levels.json";
const wordLevels: Record<string, number> = levels;

export const ageBands = [
  { level: 1, label: "2–3 tuổi" },
  { level: 2, label: "4 tuổi" },
  { level: 3, label: "5–8 tuổi" },
] as const;

export type AgeLevel = (typeof ageBands)[number]["level"];

export const topicNames = [
  "Food",
  "Fruit & veg",
  "Drinks",
  "Animals",
  "Family",
  "Colors",
  "Home",
  "Nature",
  "Body",
  "Clothes",
  "Travel",
  "Play",
  "Numbers",
  "School",
  "My day",
  "People",
  "Words",
];

export function topicsForAge(level: AgeLevel) {
  return packs
    .map((pack, index) => ({
      ...pack,
      index,
      name: topicNames[index],
      words: pack.words.filter((word) => wordLevels[word.id] <= level),
    }))
    .filter((pack) => pack.words.length >= 3);
}
