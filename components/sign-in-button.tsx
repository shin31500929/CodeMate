"use client";

import { useState } from "react";
import { ErrorMessage } from "@/components/error-message";
import { authClient } from "@/lib/auth-client";

export function SignInButton() {
  const [pending, setPending] = useState(false);
  const [failed, setFailed] = useState(false);

  async function signIn() {
    setPending(true);
    setFailed(false);
    // 成功するとGoogleのログイン画面へ移動する
    const { error } = await authClient.signIn.social({
      provider: "google",
      callbackURL: "/",
      errorCallbackURL: "/",
    });
    if (error) {
      setPending(false);
      setFailed(true);
    }
  }

  return (
    <div className="flex flex-col gap-4">
      <button
        type="button"
        onClick={signIn}
        disabled={pending}
        className="h-12 rounded-lg bg-accent px-6 font-semibold text-accent-foreground transition-[filter] hover:brightness-95 disabled:opacity-60 sm:self-start"
      >
        {pending ? "Googleに移動しています…" : "Googleでログイン"}
      </button>
      {failed && (
        <ErrorMessage>
          ログインを開始できませんでした。時間をおいてもう一度お試しください。
        </ErrorMessage>
      )}
    </div>
  );
}
