import { headers } from "next/headers";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { z } from "zod";
import { CodeBlock } from "@/components/code-block";
import { LevelMeter } from "@/components/level-meter";
import { SiteHeader } from "@/components/site-header";
import { SubmitCodeForm } from "@/components/submit-code-form";
import { auth } from "@/lib/auth";
import { isGradable } from "@/lib/grading/languages";
import { getLatestSubmission } from "@/lib/grading/queries";
import { type GradingType, LANGUAGES, LEVELS } from "@/lib/problems/options";
import { getProblem } from "@/lib/problems/queries";

// 採点には時間がかかるため、サーバーの処理時間の上限を延ばす
export const maxDuration = 300;

const LABELS: Record<
  GradingType,
  { input: string; output: string; example: string; testInput: string; testOutput: string }
> = {
  program: {
    input: "入力",
    output: "出力",
    example: "入出力例",
    testInput: "入力",
    testOutput: "出力",
  },
  sql: {
    input: "テーブル",
    output: "出力",
    example: "実行例",
    testInput: "データ",
    testOutput: "結果",
  },
  shell: {
    input: "用意されるファイル",
    output: "出力",
    example: "実行例",
    testInput: "ファイルの準備",
    testOutput: "出力",
  },
  web: {
    input: "前提",
    output: "満たす条件",
    example: "確認の例",
    testInput: "確認する式(JavaScript)",
    testOutput: "期待する値",
  },
};

export default async function ProblemPage({
  params,
}: PageProps<"/problems/[id]">) {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) redirect("/");

  const { id } = await params;
  if (!z.uuid().safeParse(id).success) notFound();

  const problem = await getProblem(id, session.user.id);
  if (!problem) notFound();

  const { name, grading } = LANGUAGES[problem.language];
  const labels = LABELS[grading];
  const latest = await getLatestSubmission(id, session.user.id);

  return (
    <>
      <SiteHeader user={session.user} />
      <main className="mx-auto flex max-w-3xl flex-col gap-10 px-4 py-8 sm:px-6 sm:py-12">
        <div className="flex flex-col gap-6">
          <Link
            href="/"
            className="self-start text-sm text-muted underline underline-offset-4 hover:text-foreground"
          >
            問題を作る画面に戻る
          </Link>
          <div className="flex flex-col gap-3">
            <h1 className="text-2xl leading-snug font-semibold wrap-anywhere sm:text-3xl sm:leading-snug">
              {problem.title}
            </h1>
            <p className="flex items-center gap-2 text-sm text-muted">
              {name} Lv.{problem.level} {LEVELS[problem.level]}
              <LevelMeter level={problem.level} />
            </p>
          </div>
        </div>

        <TextSection title="問題" text={problem.statement} />
        <TextSection title={labels.input} text={problem.inputFormat} />
        <TextSection title={labels.output} text={problem.outputFormat} />

        {problem.givenCode && (
          <section className="flex flex-col gap-3">
            <h2 className="text-lg font-semibold">用意されているコード</h2>
            <CodeBlock code={problem.givenCode} />
          </section>
        )}

        {problem.sampleTests.map((test, index) => (
          <section key={index} className="flex flex-col gap-3">
            <h2 className="text-lg font-semibold">
              {labels.example} {index + 1}
            </h2>
            <div className="grid gap-4 sm:grid-cols-2">
              <CodeBlock label={labels.testInput} code={test.input || "(なし)"} />
              <CodeBlock label={labels.testOutput} code={test.expectedOutput} />
            </div>
          </section>
        ))}

        {isGradable(problem.language) ? (
          <SubmitCodeForm
            problemId={id}
            language={problem.language}
            level={problem.level}
            initialCode={latest?.code ?? problem.starterCode}
            initialResults={latest?.results ?? null}
          />
        ) : (
          <section className="flex flex-col gap-3">
            <h2 className="text-lg font-semibold">解答</h2>
            <p className="text-sm leading-6 text-muted">
              {name}の自動採点は準備中です。
            </p>
            {problem.starterCode && (
              <CodeBlock label="書き始めのコード" code={problem.starterCode} />
            )}
          </section>
        )}
      </main>
    </>
  );
}

function TextSection({ title, text }: { title: string; text: string }) {
  return (
    <section className="flex flex-col gap-3">
      <h2 className="text-lg font-semibold">{title}</h2>
      <p className="leading-7 wrap-anywhere whitespace-pre-wrap">{text}</p>
    </section>
  );
}
