import { headers } from "next/headers";
import Link from "next/link";
import { ErrorMessage } from "@/components/error-message";
import { GenerateProblemForm } from "@/components/generate-problem-form";
import { LevelMeter } from "@/components/level-meter";
import { SignInButton } from "@/components/sign-in-button";
import { SiteHeader } from "@/components/site-header";
import { auth } from "@/lib/auth";
import { LANGUAGE_IDS, LANGUAGES } from "@/lib/problems/options";
import { listProblems } from "@/lib/problems/queries";

// 問題の生成には時間がかかるため、サーバーの処理時間の上限を延ばす
export const maxDuration = 300;

export default async function Home({ searchParams }: PageProps<"/">) {
  const session = await auth.api.getSession({ headers: await headers() });
  const { error } = await searchParams;

  if (!session) {
    return (
      <main className="mx-auto flex min-h-dvh max-w-xl flex-col justify-center gap-8 px-4 py-12 sm:px-6">
        <div className="flex flex-col gap-4">
          <h1 className="text-4xl font-semibold tracking-tight sm:text-5xl">
            Generate Assignment
          </h1>
          <p className="leading-7 text-muted">
            AIが生成する問題を解きながら、プログラミングを学べます。
            <br />
            {LANGUAGE_IDS.length}種類の言語と5段階のレベルから選べます。
          </p>
        </div>
        {error && (
          <ErrorMessage>
            ログインできませんでした。もう一度お試しください。
          </ErrorMessage>
        )}
        <SignInButton />
      </main>
    );
  }

  const problems = await listProblems(session.user.id);

  return (
    <>
      <SiteHeader user={session.user} />
      <main className="mx-auto grid max-w-5xl gap-12 px-4 py-8 sm:px-6 sm:py-12 lg:grid-cols-[minmax(0,1fr)_18rem]">
        <section>
          <h1 className="mb-8 text-2xl font-semibold">問題を作る</h1>
          <GenerateProblemForm />
        </section>

        <section>
          <h2 className="mb-4 text-lg font-semibold lg:mt-1">最近作った問題</h2>
          {problems.length > 0 ? (
            <ul className="divide-y divide-line border-y border-line">
              {problems.map((problem) => (
                <li key={problem.id}>
                  <Link
                    href={`/problems/${problem.id}`}
                    className="group flex flex-col gap-1.5 py-3"
                  >
                    <span className="leading-6 font-medium underline-offset-4 wrap-anywhere group-hover:underline">
                      {problem.title}
                    </span>
                    <span className="flex items-center gap-2 text-sm text-muted">
                      {LANGUAGES[problem.language].name} Lv.{problem.level}
                      <LevelMeter level={problem.level} />
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm leading-6 text-muted">
              まだ問題がありません。作った問題はここに並びます。
            </p>
          )}
        </section>
      </main>
    </>
  );
}
