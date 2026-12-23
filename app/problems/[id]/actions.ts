"use server";

import { headers } from "next/headers";
import { z } from "zod";
import { auth } from "@/lib/auth";
import { gradeSubmission, type TestResult, verifyTests } from "@/lib/grading/grade";
import {
  countSubmissionsSince,
  createSubmission,
  getProblemForGrading,
  markSubmissionError,
  saveResults,
  saveVerifiedTests,
} from "@/lib/grading/queries";
import { SandboxError } from "@/lib/grading/sandbox";

// 実行環境の無料枠を1人で使い切らないように、1人が24時間に提出できる数を制限する
const DAILY_LIMIT = 50;
const DAY_MS = 24 * 60 * 60 * 1000;
const MAX_CODE_LENGTH = 50_000;

const inputSchema = z.object({
  problemId: z.uuid(),
  code: z.string().refine((code) => code.trim() !== ""),
});

const ERROR_MESSAGES: Record<SandboxError["reason"], string> = {
  not_configured:
    "コードの実行環境の設定が済んでいないため、採点できません。VERCEL_TOKEN、VERCEL_TEAM_ID、VERCEL_PROJECT_IDを確認してください。",
  not_prepared:
    "この言語の実行環境の準備が済んでいないため、採点できません。npm run sandbox:setupを実行し、VERCEL_SANDBOX_SNAPSHOT_IDを確認してください。",
  busy: "コードの実行環境が混み合っているか、今月の利用枠を使い切っています。時間をおいてもう一度お試しください。",
  failed: "採点できませんでした。もう一度お試しください。",
};

export type SubmitCodeState =
  | { error: string }
  | { results: TestResult[]; labelEarned: boolean; published: boolean }
  | null;

export async function submitCodeAction(
  _previousState: SubmitCodeState,
  formData: FormData,
): Promise<SubmitCodeState> {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) {
    return { error: "ログインの有効期限が切れました。もう一度ログインしてください。" };
  }

  const input = inputSchema.safeParse({
    problemId: formData.get("problemId"),
    code: formData.get("code"),
  });
  if (!input.success) return { error: "コードを入力してください。" };
  const { problemId } = input.data;
  // フォームの改行はCRLFで届く。NUL文字は、PostgreSQLに保存できない
  const code = input.data.code.replace(/\r\n?/g, "\n").replaceAll("\0", "");
  if (code.length > MAX_CODE_LENGTH) {
    return {
      error: `コードは${MAX_CODE_LENGTH.toLocaleString("ja-JP")}文字以内にしてください。`,
    };
  }

  const userId = session.user.id;
  const problem = await getProblemForGrading(problemId, userId);
  if (!problem) return { error: "問題が見つかりません。" };
  const { language, givenCode, referenceSolution } = problem;

  const submittedToday = await countSubmissionsSince(
    userId,
    new Date(Date.now() - DAY_MS),
  );
  if (submittedToday >= DAILY_LIMIT) {
    return {
      error: `24時間に提出できるのは${DAILY_LIMIT}回までです。時間をおいてお試しください。`,
    };
  }

  const submissionId = await createSubmission({ userId, problemId, code });
  try {
    let tests = {
      sampleTests: problem.sampleTests,
      hiddenTests: problem.hiddenTests,
    };
    if (!problem.verifiedAt) {
      const verified = await verifyTests({
        language,
        givenCode,
        referenceSolution,
        ...tests,
      });
      if (!verified) {
        await markSubmissionError(submissionId);
        return {
          error:
            "この問題のテストに誤りが見つかったため、採点できません。お手数ですが、新しい問題を作ってください。",
        };
      }
      await saveVerifiedTests(problemId, verified);
      tests = verified;
    }

    const results = await gradeSubmission({
      language,
      code,
      givenCode,
      ...tests,
    });
    const outcome = await saveResults({ submissionId, userId, problem, results });
    return { results, ...outcome };
  } catch (error) {
    console.error(error);
    await markSubmissionError(submissionId);
    const reason = error instanceof SandboxError ? error.reason : "failed";
    return { error: ERROR_MESSAGES[reason] };
  }
}
