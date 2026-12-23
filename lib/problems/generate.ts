import Anthropic from "@anthropic-ai/sdk";
import { betaZodOutputFormat } from "@anthropic-ai/sdk/helpers/beta/zod";
import { z } from "zod";
import { LANGUAGES, type Language, type Level } from "./options";

const MODEL = "claude-opus-5-6";

const testCaseSchema = z.object({
  input: z.string().describe("標準入力に渡す内容。入力がない問題では空文字列"),
  expectedOutput: z.string().describe("標準出力に期待する内容"),
});

const generatedProblemSchema = z.object({
  title: z.string().min(1).describe("問題の題名。30文字以内"),
  statement: z.string().min(1).describe("問題文"),
  inputFormat: z.string().min(1).describe("入力の形式と、値の範囲などの制約"),
  outputFormat: z.string().min(1).describe("出力の形式"),
  starterCode: z.string().describe("解答の書き始めになるコード"),
  referenceSolution: z.string().min(1).describe("すべてのテストに通る模範解答"),
  sampleTests: z
    .array(testCaseSchema)
    .min(1)
    .describe("問題文と一緒に見せる入出力例。1〜3件"),
  hiddenTests: z
    .array(testCaseSchema)
    .min(3)
    .describe("採点だけに使うテスト。5〜10件"),
});

export type TestCase = z.infer<typeof testCaseSchema>;
export type GeneratedProblem = z.infer<typeof generatedProblemSchema>;

const LEVEL_GUIDES: Record<Level, string> = {
  1: "プログラミングを始めたばかりの人向け。入出力、変数、四則演算、簡単な条件分岐だけで解ける。",
  2: "基本文法を学んだ人向け。繰り返し、配列、文字列操作、関数を組み合わせて解ける。",
  3: "基本に慣れた人向け。連想配列、ソート、探索、再帰など、データ構造やアルゴリズムの選択が必要。",
  4: "実力のある人向け。動的計画法、グラフ探索、二分探索など、計算量を意識した工夫が必要。",
  5: "上級者向け。複数のアルゴリズムやデータ構造を組み合わせる、深い考察が必要。",
};

const LANGUAGE_GUIDES: Record<Language, string> = {
  python: "Python 3の標準ライブラリだけを使う。",
  javascript: "Node.jsで動かす。標準モジュールだけを使い、CommonJSで書く。",
  typescript:
    "Node.jsで動かす。標準モジュールだけを使い、enumやnamespaceは使わない。",
  java: "クラス名はMainとし、packageは宣言しない。標準ライブラリだけを使う。",
  cpp: "C++17で書き、標準ライブラリだけを使う。",
};

const SYSTEM_PROMPT = `あなたは、プログラミング学習アプリの問題を作る出題者です。学習者が自分でコードを書いて解く問題を、日本語で1問作ります。

解答は自動で採点されます。採点では、提出されたプログラムに標準入力を渡し、標準出力を期待する出力と比べます。行末と末尾の空白の違いは無視します。そのため、次の条件を守ってください。

- 標準入力から読み、標準出力に書くだけで解ける問題にする。ファイル、ネットワーク、現在時刻、乱数は使わない。
- どの入力にも、正しい出力がただ1つに決まるようにする。順序や小数の桁数などで答えが分かれる場合は、出力の形式で指定する。
- テストの期待する出力は、模範解答を1件ずつ頭の中で実行して確かめる。手で確かめきれない大きな入力は使わない。
- テストの入力は、問題文に書いた形式と制約を必ず守る。
- 採点用のテストには、最小の値や境界の値など、間違えやすい場合を含める。入出力例と同じテストは入れない。

starterCodeには、入力を読み込む部分と、解答を書く場所を示すコメントだけを書きます。解き方のヒントは書きません。

文章はそのまま画面に表示されます。Markdownの記法は使わず、段落は改行で区切ってください。入出力例は別に表示されるので、問題文には書かないでください。`;

/** 問題を生成できなかった理由のうち、利用者への案内を変えたいもの */
export class ProblemGenerationError extends Error {
  constructor(
    readonly reason: "not_configured" | "busy" | "failed",
    options?: ErrorOptions,
  ) {
    super(`Problem generation failed: ${reason}`, options);
    this.name = "ProblemGenerationError";
  }
}

export async function generateProblem({
  language,
  level,
  recentTitles,
}: {
  language: Language;
  level: Level;
  recentTitles: string[];
}): Promise<GeneratedProblem & { model: string }> {
  if (!process.env.ANTHROPIC_API_KEY) {
    throw new ProblemGenerationError("not_configured");
  }

  const prompt = [
    `言語: ${LANGUAGES[language]}。${LANGUAGE_GUIDES[language]}`,
    `レベル: ${level}(5段階)。${LEVEL_GUIDES[level]}`,
    recentTitles.length > 0 &&
      `この学習者には、次の題名の問題を出題済みです。題材も解き方も違う問題にしてください。\n${recentTitles.map((title) => `- ${title}`).join("\n")}`,
  ]
    .filter(Boolean)
    .join("\n\n");

  try {
    const message = await new Anthropic().beta.messages
      .stream({
        model: MODEL,
        max_tokens: 64000,
        // 安全性の判定で断られたときは、推奨される別のモデルで自動的にやり直す
        betas: ["server-side-fallback-2026-07-01"],
        fallbacks: "default",
        system: SYSTEM_PROMPT,
        messages: [{ role: "user", content: prompt }],
        output_config: {
          effort: "medium",
          format: betaZodOutputFormat(generatedProblemSchema),
        },
      })
      .finalMessage();

    if (message.stop_reason !== "end_turn" || !message.parsed_output) {
      throw new Error(`No usable output: ${message.stop_reason}`);
    }
    return { ...message.parsed_output, model: message.model };
  } catch (error) {
    if (
      error instanceof Anthropic.AuthenticationError ||
      error instanceof Anthropic.PermissionDeniedError
    ) {
      throw new ProblemGenerationError("not_configured", { cause: error });
    }
    if (
      error instanceof Anthropic.RateLimitError ||
      error instanceof Anthropic.InternalServerError
    ) {
      throw new ProblemGenerationError("busy", { cause: error });
    }
    throw new ProblemGenerationError("failed", { cause: error });
  }
}
