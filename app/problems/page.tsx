import type { Metadata } from "next";
import { headers } from "next/headers";
import Link from "next/link";
import { redirect } from "next/navigation";
import { z } from "zod";
import { ProblemList } from "@/components/problem-list";
import { SiteHeader } from "@/components/site-header";
import { auth } from "@/lib/auth";
import { LANGUAGE_IDS, LANGUAGES } from "@/lib/problems/options";
import { listPublishedLanguages, listPublishedProblems } from "@/lib/problems/queries";

export const metadata: Metadata = { title: "みんなの問題 | Generate Assignment" };

export default async function PublishedProblemsPage({
  searchParams,
}: PageProps<"/problems">) {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) redirect("/");

  const selected = z.enum(LANGUAGE_IDS).safeParse((await searchParams).language).data;
  const [languages, problems] = await Promise.all([
    listPublishedLanguages(),
    listPublishedProblems(session.user.id, selected),
  ]);
  const filters = [
    { name: "すべて", href: "/problems", current: !selected },
    ...LANGUAGE_IDS.filter((id) => languages.includes(id)).map((id) => ({
      name: LANGUAGES[id].name,
      href: `/problems?language=${id}`,
      current: id === selected,
    })),
  ];

  return (
    <>
      <SiteHeader user={session.user} />
      <main className="mx-auto flex max-w-3xl flex-col gap-8 px-4 py-8 sm:px-6 sm:py-12">
        <div className="flex flex-col gap-6">
          <Link
            href="/"
            className="self-start text-sm text-muted underline underline-offset-4 hover:text-foreground"
          >
            問題を作る画面に戻る
          </Link>
          <div className="flex flex-col gap-3">
            <h1 className="text-2xl font-semibold">みんなの問題</h1>
            <p className="text-sm leading-6 text-muted">
              作った人が正解した問題です。解くと、ラベルを獲得できます。
            </p>
          </div>
        </div>

        {languages.length > 1 && (
          <nav aria-label="言語で絞り込む" className="flex flex-wrap gap-2">
            {filters.map(({ name, href, current }) => (
              <Link
                key={href}
                href={href}
                aria-current={current ? "page" : undefined}
                className="flex min-h-11 items-center rounded-lg border border-control bg-surface px-3 text-sm transition-colors hover:border-foreground aria-[current]:border-accent aria-[current]:bg-accent aria-[current]:font-semibold aria-[current]:text-accent-foreground"
              >
                {name}
              </Link>
            ))}
          </nav>
        )}

        {problems.length > 0 ? (
          <ProblemList problems={problems} />
        ) : (
          <p className="text-sm leading-6 text-muted">
            まだ公開された問題がありません。
          </p>
        )}
      </main>
    </>
  );
}
