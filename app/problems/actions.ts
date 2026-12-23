"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { z } from "zod";
import { auth } from "@/lib/auth";
import { verifyTests } from "@/lib/grading/grade";
import { isGradable } from "@/lib/grading/languages";
import { SandboxError } from "@/lib/grading/sandbox";
import {
  type GeneratedProblem,
  generateProblem,
  ProblemGenerationError,
} from "@/lib/problems/generate";
import { type Language, LANGUAGE_IDS, LEVEL_IDS } from "@/lib/problems/options";
import {
  countProblemsSince,
  createProblem,
  listRecentTitles,
} from "@/lib/problems/queries";

// AIの利用料金が膨らまないように、1人が24時間に生成できる数を制限する
const DAILY_LIMIT = 20;
const DAY_MS = 24 * 60 * 60 * 1000;

const inputSchema = z.object({
  language: z.enum(LANGUAGE_IDS),
  level: z.coerce.number().pipe(z.literal(LEVEL_IDS)),
});

const ERROR_MESSAGES: Record<ProblemGenerationError["reason"], string> = {
  not_configured:
    "AIの設定が済んでいないため、問題を生成できません。ANTHROPIC_API_KEYを確認してください。",
  busy: "AIが混み合っています。時間をおいてもう一度お試しください。",
  failed: "問題を生成できませんでした。もう一度お試しください。",
};

export type GenerateProblemState = { error: string } | null;

export async function generateProblemAction(
  _previousState: GenerateProblemState,
  formData: FormData,
): Promise<GenerateProblemState> {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) {
    return { error: "ログインの有効期限が切れました。もう一度ログインしてください。" };
  }

  const input = inputSchema.safeParse({
    language: formData.get("language"),
    level: formData.get("level"),
  });
  if (!input.success) {
    return { error: "言語とレベルを選んでください。" };
  }

  const userId = session.user.id;
  const { language, level } = input.data;

  const generatedToday = await countProblemsSince(
    userId,
    new Date(Date.now() - DAY_MS),
  );
  if (generatedToday >= DAILY_LIMIT) {
    return {
      error: `24時間に生成できる問題は${DAILY_LIMIT}問までです。時間をおいてお試しください。`,
    };
  }

  let id: string;
  try {
    const generated = await generateProblem({
      language,
      level,
      recentTitles: await listRecentTitles(userId, language, level),
    });
    const verified = await verifyGenerated(language, generated);
    id = await createProblem({
      ...generated,
      ...verified,
      userId,
      language,
      level,
    });
  } catch (error) {
    console.error(error);
    const reason =
      error instanceof ProblemGenerationError ? error.reason : "failed";
    return { error: ERROR_MESSAGES[reason] };
  }

  redirect(`/problems/${id}`);
}

/**
 * 模範解答を実行して、テストが正しいことを確かめる。
 * 今は確かめられないときも問題は使えるようにし、最初に採点するときに確かめる
 */
async function verifyGenerated(language: Language, generated: GeneratedProblem) {
  if (!isGradable(language)) return { verifiedAt: null };
  try {
    const verified = await verifyTests({ language, ...generated });
    if (!verified) {
      throw new ProblemGenerationError("failed", {
        cause: new Error("Reference solution does not match the tests"),
      });
    }
    return { ...verified, verifiedAt: new Date() };
  } catch (error) {
    if (!(error instanceof SandboxError)) throw error;
    console.error(error);
    return { verifiedAt: null };
  }
}
