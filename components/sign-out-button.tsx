"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { ErrorMessage } from "@/components/error-message";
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
    <div className="relative -mr-3 shrink-0">
      <button
        type="button"
        onClick={signOut}
        disabled={pending}
        className="h-10 rounded-lg px-3 text-sm text-muted transition-colors hover:bg-background hover:text-foreground disabled:opacity-50"
      >
        ログアウト
      </button>
      {failed && (
        <div className="absolute top-full right-3 z-10 mt-2 w-64">
          <ErrorMessage>
            ログアウトできませんでした。もう一度お試しください。
          </ErrorMessage>
        </div>
      )}
    </div>
  );
}
