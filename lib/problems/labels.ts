import type { GradingType } from "./options";

// 採点のしかたごとの、画面に出す見出し
export const GRADING_LABELS: Record<
  GradingType,
  {
    input: string;
    output: string;
    example: string;
    testInput: string;
    testOutput: string;
    actualOutput: string;
  }
> = {
  program: {
    input: "入力",
    output: "出力",
    example: "入出力例",
    testInput: "入力",
    testOutput: "出力",
    actualOutput: "あなたの出力",
  },
  sql: {
    input: "テーブル",
    output: "出力",
    example: "実行例",
    testInput: "データ",
    testOutput: "結果",
    actualOutput: "あなたの結果",
  },
  shell: {
    input: "用意されるファイル",
    output: "出力",
    example: "実行例",
    testInput: "ファイルの準備",
    testOutput: "出力",
    actualOutput: "あなたの出力",
  },
  web: {
    input: "前提",
    output: "満たす条件",
    example: "確認の例",
    testInput: "確認する式(JavaScript)",
    testOutput: "期待する値",
    actualOutput: "実際の値",
  },
};
