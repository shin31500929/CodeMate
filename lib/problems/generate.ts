import Anthropic from "@anthropic-ai/sdk";
import { betaZodOutputFormat } from "@anthropic-ai/sdk/helpers/beta/zod";
import { z } from "zod";
import type { Language, Level } from "./options";
import { buildPrompt } from "./prompt";

const MODEL = "claude-opus-5-6";

const testCaseSchema = z.object({
  input: z.string().describe("テストの入力。入力がない問題では空文字列"),
  expectedOutput: z.string().describe("期待する結果"),
});

const generatedProblemSchema = z.object({
  title: z.string().min(1).describe("問題の題名。30文字以内"),
  statement: z.string().min(1).describe("問題文"),
  inputFormat: z.string().min(1).describe("入力や前提の説明と制約"),
  outputFormat: z.string().min(1).describe("出力の形式、または満たす条件"),
  givenCode: z
    .string()
    .describe("学習者に見せる、採点でも使うコード。ない場合は空文字列"),
  starterCode: z.string().describe("解答の書き始めになるコード"),
  referenceSolution: z.string().min(1).describe("すべてのテストに通る模範解答"),
  sampleTests: z
    .array(testCaseSchema)
    .min(1)
    .describe("問題文と一緒に見せるテストの例。1〜3件"),
  hiddenTests: z
    .array(testCaseSchema)
    .min(3)
    .describe("採点だけに使うテスト。5〜10件"),
});

export type TestCase = z.infer<typeof testCaseSchema>;
export type GeneratedProblem = z.infer<typeof generatedProblemSchema>;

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

  const prompt = buildPrompt({ language, level, recentTitles });

  try {
    const message = await new Anthropic().beta.messages
      .stream({
        model: MODEL,
        max_tokens: 64000,
        // 安全性の判定で断られたときは、推奨される別のモデルで自動的にやり直す
        betas: ["server-side-fallback-2026-07-01"],
        fallbacks: "default",
        system: prompt.system,
        messages: [{ role: "user", content: prompt.user }],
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
