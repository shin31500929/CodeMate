import { headers } from "next/headers";
import Image from "next/image";
import Link from "next/link";
import { GenerateProblemForm } from "@/components/generate-problem-form";
import { SignInButton } from "@/components/sign-in-button";
import { SignOutButton } from "@/components/sign-out-button";
import { auth } from "@/lib/auth";
import { LANGUAGES } from "@/lib/problems/options";
import { listProblems } from "@/lib/problems/queries";

// 問題の生成には時間がかかるため、サーバーの処理時間の上限を延ばす
export const maxDuration = 300;

export default async function Home({ searchParams }: PageProps<"/">) {
  const session = await auth.api.getSession({ headers: await headers() });
  const { error } = await searchParams;
  const problems = session ? await listProblems(session.user.id) : [];

  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-8 px-6 py-12 text-center">
      <div className="flex flex-col gap-3">
        <h1 className="text-3xl font-semibold tracking-tight">
          Generate Assignment
        </h1>
        <p className="text-zinc-600 dark:text-zinc-400">
          AIが生成する問題を解きながら、プログラミングを学べます。
        </p>
      </div>

      {session ? (
        <>
          <div className="flex items-center gap-4 text-left">
            {session.user.image && (
              <Image
                src={session.user.image}
                alt=""
                width={48}
                height={48}
                className="rounded-full"
              />
            )}
            <div>
              <p className="font-medium">{session.user.name}</p>
              <p className="text-sm text-zinc-600 dark:text-zinc-400">
                {session.user.email}
              </p>
            </div>
          </div>

          <section className="flex w-full max-w-xl flex-col gap-4 text-left">
            <h2 className="text-xl font-semibold">問題を作る</h2>
            <GenerateProblemForm />
          </section>

          {problems.length > 0 && (
            <section className="flex w-full max-w-xl flex-col gap-4 text-left">
              <h2 className="text-xl font-semibold">最近作った問題</h2>
              <ul className="divide-y divide-black/10 dark:divide-white/15">
                {problems.map((problem) => (
                  <li key={problem.id}>
                    <Link
                      href={`/problems/${problem.id}`}
                      className="flex items-baseline justify-between gap-4 py-3 underline-offset-4 hover:underline"
                    >
                      <span className="min-w-0 break-words">
                        {problem.title}
                      </span>
                      <span className="shrink-0 text-sm text-zinc-600 dark:text-zinc-400">
                        {LANGUAGES[problem.language].name} Lv.{problem.level}
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          )}

          <SignOutButton />
        </>
      ) : (
        <>
          {error && (
            <p role="alert" className="text-sm text-red-600 dark:text-red-400">
              ログインできませんでした。もう一度お試しください。
            </p>
          )}
          <SignInButton />
        </>
      )}
    </main>
  );
}
