"use client";

import { type FormEvent, startTransition, useActionState } from "react";
import { submitCodeAction } from "@/app/problems/[id]/actions";
import { CodeEditor } from "@/components/code-editor";
import { ErrorMessage } from "@/components/error-message";
import { GradingResult } from "@/components/grading-result";
import type { TestResult } from "@/lib/grading/grade";
import type { Language, Level } from "@/lib/problems/options";

const WIDE_INDENT: Language[] = ["python", "java", "csharp", "php", "rust", "kotlin"];

type Props = {
  problemId: string;
  language: Language;
  level: Level;
  initialCode: string;
  initialResults: TestResult[] | null;
};

export function SubmitCodeForm({
  problemId,
  language,
  level,
  initialCode,
  initialResults,
}: Props) {
  const [state, formAction, pending] = useActionState(
    submitCodeAction,
    initialResults && {
      results: initialResults,
      labelEarned: false,
      published: false,
    },
  );

  // formのactionに渡すと、完了後に入力がリセットされるため、自分で送信する
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    startTransition(() => formAction(formData));
  }

  return (
    <section className="flex flex-col gap-6">
      <form onSubmit={submit} className="flex flex-col gap-4">
        <h2 id="code-heading" className="text-lg font-semibold">
          解答
        </h2>
        <input type="hidden" name="problemId" value={problemId} />
        <CodeEditor
          name="code"
          defaultValue={initialCode}
          indent={WIDE_INDENT.includes(language) ? "    " : "  "}
          disabled={pending}
          aria-labelledby="code-heading"
          aria-describedby="code-help"
        />
        <p id="code-help" className="text-sm text-muted">
          Tabキーで字下げします。Escキーを押してからTabキーを押すと、次の項目へ移動します。
        </p>
        <button
          type="submit"
          disabled={pending}
          className="h-12 rounded-lg bg-foreground px-6 font-semibold text-background transition-opacity hover:opacity-85 disabled:opacity-60"
        >
          {pending ? "採点しています…" : "提出して採点する"}
        </button>
      </form>

      <div role="status" className="empty:hidden">
        {pending && (
          <p className="text-sm text-muted">
            テストを実行しています。1分ほどかかることがあります。
          </p>
        )}
        {!pending && state && "results" in state && (
          <GradingResult {...state} language={language} level={level} />
        )}
      </div>
      {!pending && state && "error" in state && (
        <ErrorMessage>{state.error}</ErrorMessage>
      )}
    </section>
  );
}
