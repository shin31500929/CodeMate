"use client";

import { startTransition, useActionState, type FormEvent } from "react";
import { generateProblemAction } from "@/app/problems/actions";
import { ErrorMessage } from "@/components/error-message";
import { LevelMeter } from "@/components/level-meter";
import {
  LANGUAGE_IDS,
  LANGUAGES,
  LEVEL_IDS,
  LEVELS,
} from "@/lib/problems/options";

const optionClassName =
  "flex min-h-11 cursor-pointer items-center rounded-lg border border-control bg-surface text-sm transition-colors hover:border-foreground has-checked:border-accent has-checked:bg-accent has-checked:font-semibold has-checked:text-accent-foreground has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-foreground has-disabled:cursor-not-allowed has-disabled:opacity-60";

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
    <form onSubmit={submit} className="flex flex-col gap-8">
      <fieldset disabled={pending}>
        <legend className="mb-3 text-sm font-semibold">言語</legend>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          {LANGUAGE_IDS.map((id, index) => (
            <label key={id} className={`${optionClassName} px-3`}>
              <input
                type="radio"
                name="language"
                value={id}
                defaultChecked={index === 0}
                className="sr-only"
              />
              {LANGUAGES[id].name}
            </label>
          ))}
        </div>
      </fieldset>

      <fieldset disabled={pending}>
        <legend className="mb-3 text-sm font-semibold">レベル</legend>
        <div className="grid gap-2 sm:grid-cols-5">
          {LEVEL_IDS.map((id, index) => (
            <label
              key={id}
              className={`${optionClassName} justify-between gap-2 px-3 sm:flex-col sm:items-start sm:py-3`}
            >
              <input
                type="radio"
                name="level"
                value={id}
                defaultChecked={index === 0}
                className="sr-only"
              />
              <span>
                Lv.{id} {LEVELS[id]}
              </span>
              <LevelMeter level={id} />
            </label>
          ))}
        </div>
      </fieldset>

      <div className="flex flex-col gap-4">
        <button
          type="submit"
          disabled={pending}
          className="h-12 rounded-lg bg-foreground px-6 font-semibold text-background transition-opacity hover:opacity-85 disabled:opacity-60"
        >
          {pending ? "問題を生成しています…" : "問題を生成する"}
        </button>
        <p role="status" className="text-sm text-muted empty:hidden">
          {pending && "1分以上かかることがあります。このままお待ちください。"}
        </p>
        {state && !pending && <ErrorMessage>{state.error}</ErrorMessage>}
      </div>
    </form>
  );
}
