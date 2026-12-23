import { headers } from "next/headers";
import Link from "next/link";
import { ErrorMessage } from "@/components/error-message";
import { GenerateProblemForm } from "@/components/generate-problem-form";
import { LabelBadge } from "@/components/label-badge";
import { ProblemList } from "@/components/problem-list";
import { SignInButton } from "@/components/sign-in-button";
import { SiteHeader } from "@/components/site-header";
import { auth } from "@/lib/auth";
import { listLabels } from "@/lib/grading/queries";
import { LANGUAGE_IDS } from "@/lib/problems/options";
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

  const [problems, labels] = await Promise.all([
    listProblems(session.user.id),
    listLabels(session.user.id),
  ]);

  return (
    <>
      <SiteHeader user={session.user} />
      <main className="mx-auto grid max-w-5xl gap-12 px-4 py-8 sm:px-6 sm:py-12 lg:grid-cols-[minmax(0,1fr)_18rem]">
        <section>
          <h1 className="mb-8 text-2xl font-semibold">問題を作る</h1>
          <GenerateProblemForm />
        </section>

        <div className="flex flex-col gap-10">
          <section>
            <h2 className="mb-4 text-lg font-semibold lg:mt-1">獲得したラベル</h2>
            {labels.length > 0 ? (
              <ul className="flex flex-wrap gap-2">
                {labels.map(({ language, level }) => (
                  <li key={`${language}-${level}`}>
                    <LabelBadge language={language} level={level} />
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-sm leading-6 text-muted">
                問題に正解すると、その言語とレベルのラベルがここに並びます。
              </p>
            )}
          </section>

          <section>
            <h2 className="mb-4 text-lg font-semibold">最近作った問題</h2>
            {problems.length > 0 ? (
              <ProblemList problems={problems} />
            ) : (
              <p className="text-sm leading-6 text-muted">
                まだ問題がありません。作った問題はここに並びます。
              </p>
            )}
            <Link
              href="/problems"
              className="mt-4 inline-block text-sm underline underline-offset-4 hover:text-muted"
            >
              みんなの問題を見る
            </Link>
          </section>
        </div>
      </main>
    </>
  );
}
