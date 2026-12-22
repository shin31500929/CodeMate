import { headers } from "next/headers";
import Image from "next/image";
import { SignInButton } from "@/components/sign-in-button";
import { SignOutButton } from "@/components/sign-out-button";
import { auth } from "@/lib/auth";

export default async function Home({ searchParams }: PageProps<"/">) {
  const session = await auth.api.getSession({ headers: await headers() });
  const { error } = await searchParams;

  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-8 px-6 text-center">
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
