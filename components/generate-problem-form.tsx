"use client";

import { startTransition, useActionState, type FormEvent } from "react";
import { generateProblemAction } from "@/app/problems/actions";
import {
  LANGUAGE_IDS,
  LANGUAGES,
  LEVEL_IDS,
  LEVELS,
} from "@/lib/problems/options";

const selectClassName =
  "h-12 w-full rounded-lg border border-black/15 bg-background px-3 disabled:opacity-50 dark:border-white/20";

export function GenerateProblemForm() {
  const [state, formAction, pending] = useActionState(
    generateProblemAction,
    null,
  );

  // formのactionに渡すと、完了後に選択がリセットされるため、自分で送信する
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    startTransition(() => formAction(formData));
  }

  return (
    <form onSubmit={submit} className="flex flex-col gap-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="flex flex-col gap-2 text-sm font-medium">
          言語
          <select
            name="language"
            disabled={pending}
            className={selectClassName}
          >
            {LANGUAGE_IDS.map((id) => (
              <option key={id} value={id}>
                {LANGUAGES[id].name}
              </option>
            ))}
          </select>
        </label>
        <label className="flex flex-col gap-2 text-sm font-medium">
          レベル
          <select
            name="level"
            disabled={pending}
            className={selectClassName}
          >
            {LEVEL_IDS.map((id) => (
              <option key={id} value={id}>
                Lv.{id} {LEVELS[id]}
              </option>
            ))}
          </select>
        </label>
      </div>
      <button
        type="submit"
        disabled={pending}
        className="h-12 rounded-full bg-foreground px-6 font-medium text-background transition-opacity hover:opacity-85 disabled:opacity-50"
      >
        {pending ? "問題を生成しています…" : "問題を生成する"}
      </button>
      <p role="status" className="text-sm text-zinc-600 dark:text-zinc-400">
        {pending && "1分以上かかることがあります。このままお待ちください。"}
      </p>
      {state && !pending && (
        <p role="alert" className="text-sm text-red-600 dark:text-red-400">
          {state.error}
        </p>
      )}
    </form>
  );
}
