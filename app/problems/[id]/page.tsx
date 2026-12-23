import { headers } from "next/headers";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { z } from "zod";
import { auth } from "@/lib/auth";
import { type GradingType, LANGUAGES } from "@/lib/problems/options";
import { getProblem } from "@/lib/problems/queries";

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

  return (
    <main className="mx-auto flex max-w-3xl flex-col gap-8 px-6 py-12">
      <Link
        href="/"
        className="text-sm text-zinc-600 underline-offset-4 hover:underline dark:text-zinc-400"
      >
        トップに戻る
      </Link>

      <header className="flex flex-col gap-2">
        <p className="text-sm text-zinc-600 dark:text-zinc-400">
          {name} Lv.{problem.level}
        </p>
        <h1 className="text-3xl font-semibold tracking-tight">
          {problem.title}
        </h1>
      </header>

      <TextSection title="問題" text={problem.statement} />
      <TextSection title={labels.input} text={problem.inputFormat} />
      <TextSection title={labels.output} text={problem.outputFormat} />

      {problem.givenCode && (
        <section className="flex flex-col gap-3">
          <h2 className="text-xl font-semibold">用意されているコード</h2>
          <CodeBlock code={problem.givenCode} />
        </section>
      )}

      {problem.sampleTests.map((test, index) => (
        <section key={index} className="flex flex-col gap-3">
          <h2 className="text-xl font-semibold">
            {labels.example} {index + 1}
          </h2>
          <div className="grid gap-4 sm:grid-cols-2">
            <CodeBlock label={labels.testInput} code={test.input || "(なし)"} />
            <CodeBlock label={labels.testOutput} code={test.expectedOutput} />
          </div>
        </section>
      ))}

      {problem.starterCode && (
        <section className="flex flex-col gap-3">
          <h2 className="text-xl font-semibold">書き始めのコード</h2>
          <CodeBlock code={problem.starterCode} />
        </section>
      )}
    </main>
  );
}

function TextSection({ title, text }: { title: string; text: string }) {
  return (
    <section className="flex flex-col gap-3">
      <h2 className="text-xl font-semibold">{title}</h2>
      <p className="leading-7 break-words whitespace-pre-wrap">{text}</p>
    </section>
  );
}

function CodeBlock({ label, code }: { label?: string; code: string }) {
  return (
    <div className="flex min-w-0 flex-col gap-2">
      {label && <h3 className="text-sm font-medium">{label}</h3>}
      <pre className="overflow-x-auto rounded-lg bg-black/5 p-4 font-mono text-sm dark:bg-white/10">
        {code}
      </pre>
    </div>
  );
}
