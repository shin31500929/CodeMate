import type { Language } from "@/lib/problems/options";

// 自動採点に対応した言語と、サンドボックスでの動かし方
const PROGRAMS = {
  python: { fileName: "main.py", command: ["python3", "main.py"] },
  javascript: { fileName: "main.js", command: ["node", "main.js"] },
  // 型の記述は、Node.jsが取り除いてから実行する。型の誤りは調べない
  typescript: { fileName: "main.ts", command: ["node", "main.ts"] },
} as const satisfies Partial<
  Record<Language, { fileName: string; command: readonly string[] }>
>;

export type GradableLanguage = keyof typeof PROGRAMS;

export function isGradable(language: Language): language is GradableLanguage {
  return language in PROGRAMS;
}

export function getProgram(language: GradableLanguage) {
  return PROGRAMS[language];
}
