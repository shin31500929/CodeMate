import { and, asc, count, desc, eq, gt, inArray, isNotNull, isNull, or } from "drizzle-orm";
import { db } from "@/lib/db";
import { label, problem, submission } from "@/lib/db/schema";
import type { TestCase } from "@/lib/problems/generate";
import type { TestResult } from "./grade";

/** 採点に使う問題の内容。模範解答と採点用のテストを含むため、画面には渡さない */
export async function getProblemForGrading(id: string, userId: string) {
  const [found] = await db
    .select({
      id: problem.id,
      userId: problem.userId,
      language: problem.language,
      level: problem.level,
      givenCode: problem.givenCode,
      referenceSolution: problem.referenceSolution,
      sampleTests: problem.sampleTests,
      hiddenTests: problem.hiddenTests,
      verifiedAt: problem.verifiedAt,
    })
    .from(problem)
    .where(
      and(
        eq(problem.id, id),
        or(eq(problem.userId, userId), isNotNull(problem.publishedAt)),
      ),
    );
  return found;
}

export type ProblemForGrading = NonNullable<
  Awaited<ReturnType<typeof getProblemForGrading>>
>;

export async function saveVerifiedTests(
  id: string,
  tests: { sampleTests: TestCase[]; hiddenTests: TestCase[] },
) {
  await db
    .update(problem)
    .set({ ...tests, verifiedAt: new Date() })
    .where(eq(problem.id, id));
}

export async function countSubmissionsSince(userId: string, since: Date) {
  const [row] = await db
    .select({ value: count() })
    .from(submission)
    .where(and(eq(submission.userId, userId), gt(submission.createdAt, since)));
  return row.value;
}

export async function createSubmission(values: {
  userId: string;
  problemId: string;
  code: string;
}) {
  const [created] = await db
    .insert(submission)
    .values(values)
    .returning({ id: submission.id });
  return created.id;
}

export async function markSubmissionError(id: string) {
  await db
    .update(submission)
    .set({ status: "error" })
    .where(eq(submission.id, id));
}

/** 採点の結果を保存する。正解なら、ラベルを渡し、作った人の正解なら問題を公開する */
export async function saveResults({
  submissionId,
  userId,
  problem: { id: problemId, userId: authorId, language, level },
  results,
}: {
  submissionId: string;
  userId: string;
  problem: ProblemForGrading;
  results: TestResult[];
}) {
  const passed = results.every((result) => result.status === "passed");

  return db.transaction(async (tx) => {
    await tx
      .update(submission)
      .set({ status: passed ? "passed" : "failed", results })
      .where(eq(submission.id, submissionId));
    if (!passed) return { labelEarned: false, published: false };

    const earned = await tx
      .insert(label)
      .values({ userId, language, level })
      .onConflictDoNothing()
      .returning({ level: label.level });

    const published =
      userId === authorId
        ? await tx
            .update(problem)
            .set({ publishedAt: new Date() })
            .where(and(eq(problem.id, problemId), isNull(problem.publishedAt)))
            .returning({ id: problem.id })
        : [];

    return { labelEarned: earned.length > 0, published: published.length > 0 };
  });
}

/** 採点が済んだ提出のうち、最後のもの */
export async function getLatestSubmission(problemId: string, userId: string) {
  const [found] = await db
    .select({ code: submission.code, results: submission.results })
    .from(submission)
    .where(
      and(
        eq(submission.problemId, problemId),
        eq(submission.userId, userId),
        inArray(submission.status, ["passed", "failed"]),
      ),
    )
    .orderBy(desc(submission.createdAt))
    .limit(1);
  return found;
}

export async function listLabels(userId: string) {
  return db
    .select({ language: label.language, level: label.level })
    .from(label)
    .where(eq(label.userId, userId))
    .orderBy(asc(label.language), asc(label.level));
}
