// 採点のしかた。問題とテストの形は、これで決まる
// - program: 標準入力を渡して、標準出力を比べる
// - sql: テーブルを用意してSQLを実行し、結果の行を比べる
// - shell: ファイルを用意してコマンドを実行し、標準出力を比べる
// - web: ブラウザで表示し、JavaScriptの式の値を比べる
export type GradingType = "program" | "sql" | "shell" | "web";

// 出題できる言語。DBにはキーを保存する
export const LANGUAGES = {
  python: { name: "Python", grading: "program" },
  javascript: { name: "JavaScript", grading: "program" },
  typescript: { name: "TypeScript", grading: "program" },
  c: { name: "C", grading: "program" },
  cpp: { name: "C++", grading: "program" },
  java: { name: "Java", grading: "program" },
  csharp: { name: "C#", grading: "program" },
  go: { name: "Go", grading: "program" },
  php: { name: "PHP", grading: "program" },
  rust: { name: "Rust", grading: "program" },
  html: { name: "HTML", grading: "web" },
  css: { name: "CSS", grading: "web" },
  sql: { name: "SQL", grading: "sql" },
  kotlin: { name: "Kotlin", grading: "program" },
  swift: { name: "Swift", grading: "program" },
  shell: { name: "シェルコマンド", grading: "shell" },
} as const satisfies Record<string, { name: string; grading: GradingType }>;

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
