"use client";

import { useState } from "react";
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
    <div className="flex flex-col items-center gap-3">
      <button
        type="button"
        onClick={signIn}
        disabled={pending}
        className="h-12 rounded-full bg-foreground px-6 font-medium text-background transition-opacity hover:opacity-85 disabled:opacity-50"
      >
        {pending ? "Googleに移動しています…" : "Googleでログイン"}
      </button>
      {failed && (
        <p role="alert" className="text-sm text-red-600 dark:text-red-400">
          ログインを開始できませんでした。時間をおいてもう一度お試しください。
        </p>
      )}
    </div>
  );
}
