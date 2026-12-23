import { headers } from "next/headers";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { z } from "zod";
import { auth } from "@/lib/auth";
import { LANGUAGES } from "@/lib/problems/options";
import { getProblem } from "@/lib/problems/queries";

export default async function ProblemPage({
  params,
}: PageProps<"/problems/[id]">) {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) redirect("/");

  const { id } = await params;
  if (!z.uuid().safeParse(id).success) notFound();

  const problem = await getProblem(id, session.user.id);
  if (!problem) notFound();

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
          {LANGUAGES[problem.language]} Lv.{problem.level}
        </p>
        <h1 className="text-3xl font-semibold tracking-tight">
          {problem.title}
        </h1>
      </header>

      <TextSection title="問題" text={problem.statement} />
      <TextSection title="入力" text={problem.inputFormat} />
      <TextSection title="出力" text={problem.outputFormat} />

      {problem.sampleTests.map((test, index) => (
        <section key={index} className="flex flex-col gap-3">
          <h2 className="text-xl font-semibold">入出力例 {index + 1}</h2>
          <div className="grid gap-4 sm:grid-cols-2">
            <CodeBlock label="入力" code={test.input || "(入力なし)"} />
            <CodeBlock label="出力" code={test.expectedOutput} />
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
