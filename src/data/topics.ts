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
