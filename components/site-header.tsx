import Image from "next/image";
import Link from "next/link";
import { SignOutButton } from "@/components/sign-out-button";

type Props = {
  user: { name: string; email: string; image?: string | null };
};

export function SiteHeader({ user }: Props) {
  return (
    <header className="border-b border-line bg-surface">
      <div className="mx-auto flex h-16 max-w-5xl items-center justify-between gap-4 px-4 sm:px-6">
        <Link href="/" className="font-semibold tracking-tight">
          Generate Assignment
        </Link>
        <div className="flex min-w-0 items-center gap-3">
          {user.image && (
            <Image
              src={user.image}
              alt=""
              width={32}
              height={32}
              className="shrink-0 rounded-full"
            />
          )}
          <div className="hidden min-w-0 leading-tight sm:block">
            <p className="truncate text-sm font-medium">{user.name}</p>
            <p className="truncate text-xs text-muted">{user.email}</p>
          </div>
          <SignOutButton />
        </div>
      </div>
    </header>
  );
}
