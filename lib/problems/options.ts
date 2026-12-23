// 出題できる言語。DBにはキーを保存する
export const LANGUAGES = {
  python: "Python",
  javascript: "JavaScript",
  typescript: "TypeScript",
  java: "Java",
  cpp: "C++",
} as const;

export type Language = keyof typeof LANGUAGES;

export const LANGUAGE_IDS = Object.keys(LANGUAGES) as [Language, ...Language[]];

export const LEVELS = {
  1: "入門",
  2: "初級",
  3: "中級",
  4: "上級",
  5: "最上級",
} as const;

export type Level = keyof typeof LEVELS;

export const LEVEL_IDS = [1, 2, 3, 4, 5] as const satisfies readonly Level[];
