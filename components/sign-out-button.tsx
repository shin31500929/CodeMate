"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { authClient } from "@/lib/auth-client";

export function SignOutButton() {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [failed, setFailed] = useState(false);

  async function signOut() {
    setPending(true);
    setFailed(false);
    const { error } = await authClient.signOut();
    setPending(false);
    if (error) {
      setFailed(true);
      return;
    }
    router.refresh();
  }

  return (
    <div className="flex flex-col items-center gap-3">
      <button
        type="button"
        onClick={signOut}
        disabled={pending}
        className="h-12 rounded-full border border-black/15 px-6 font-medium transition-colors hover:bg-black/5 disabled:opacity-50 dark:border-white/20 dark:hover:bg-white/10"
      >
        ログアウト
      </button>
      {failed && (
        <p role="alert" className="text-sm text-red-600 dark:text-red-400">
          ログアウトできませんでした。もう一度お試しください。
        </p>
      )}
    </div>
  );
}
