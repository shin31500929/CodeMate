import { and, count, desc, eq, exists, gt, isNotNull, or, type SQL } from "drizzle-orm";
import { db } from "@/lib/db";
import { problem, submission } from "@/lib/db/schema";
import type { GeneratedProblem } from "./generate";
import type { Language, Level } from "./options";

export async function createProblem(
  values: GeneratedProblem & {
    userId: string;
    language: Language;
    level: Level;
    model: string;
    verifiedAt: Date | null;
  },
) {
  const [created] = await db
    .insert(problem)
    .values(values)
    .returning({ id: problem.id });
  return created.id;
}

/**
 * 画面に表示する問題。模範解答と採点用のテストは含めない。
 * 作った人が正解するまでは、作った人だけが見られる
 */
export async function getProblem(id: string, userId: string) {
  const [found] = await db
    .select({
      title: problem.title,
      language: problem.language,
      level: problem.level,
      statement: problem.statement,
      inputFormat: problem.inputFormat,
      outputFormat: problem.outputFormat,
      givenCode: problem.givenCode,
      starterCode: problem.starterCode,
      sampleTests: problem.sampleTests,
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

/** この人が正解したことのある問題かどうか */
function isSolvedBy(userId: string) {
  return exists(
    db
      .select({ id: submission.id })
      .from(submission)
      .where(
        and(
          eq(submission.problemId, problem.id),
          eq(submission.userId, userId),
          eq(submission.status, "passed"),
        ),
      ),
  ) as SQL<boolean>;
}

/** ほかの人にも公開された問題を、新しい順に返す */
export async function listPublishedProblems(userId: string, language?: Language) {
  return db
    .select({
      id: problem.id,
      title: problem.title,
      language: problem.language,
      level: problem.level,
      solved: isSolvedBy(userId),
    })
    .from(problem)
    .where(
      and(
        isNotNull(problem.publishedAt),
        language && eq(problem.language, language),
      ),
    )
    .orderBy(desc(problem.publishedAt))
    .limit(50);
}

export async function listPublishedLanguages() {
  const rows = await db
    .selectDistinct({ language: problem.language })
    .from(problem)
    .where(isNotNull(problem.publishedAt));
  return rows.map((row) => row.language);
}

export async function listProblems(userId: string) {
  return db
    .select({
      id: problem.id,
      title: problem.title,
      language: problem.language,
      level: problem.level,
      solved: isSolvedBy(userId),
    })
    .from(problem)
    .where(eq(problem.userId, userId))
    .orderBy(desc(problem.createdAt))
    .limit(20);
}

export async function listRecentTitles(
  userId: string,
  language: Language,
  level: Level,
) {
  const rows = await db
    .select({ title: problem.title })
    .from(problem)
    .where(
      and(
        eq(problem.userId, userId),
        eq(problem.language, language),
        eq(problem.level, level),
      ),
    )
    .orderBy(desc(problem.createdAt))
    .limit(20);
  return rows.map((row) => row.title);
}

export async function countProblemsSince(userId: string, since: Date) {
  const [row] = await db
    .select({ value: count() })
    .from(problem)
    .where(and(eq(problem.userId, userId), gt(problem.createdAt, since)));
  return row.value;
}
