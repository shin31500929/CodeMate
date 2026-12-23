"use client";

import { type KeyboardEvent, useRef } from "react";

type Props = {
  name: string;
  defaultValue: string;
  indent: string;
  disabled: boolean;
  "aria-labelledby": string;
  "aria-describedby": string;
};

/** Tabキーで字下げできるテキスト欄。Escキーの直後のTabキーでは、次の項目へ移動する */
export function CodeEditor({ indent, ...props }: Props) {
  const leaving = useRef(false);

  function handleKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (event.nativeEvent.isComposing) return;
    if (event.key === "Escape") {
      leaving.current = true;
      return;
    }
    // Shiftだけを押した時点では、まだ移動の途中とみなす
    if (event.key === "Shift") return;
    const isLeaving = leaving.current;
    leaving.current = false;

    const { value, selectionStart } = event.currentTarget;
    if (event.key === "Tab" && !event.shiftKey && !isLeaving) {
      event.preventDefault();
      insertText(indent);
    } else if (event.key === "Enter" && !event.metaKey && !event.ctrlKey) {
      // 今の行の字下げを引き継ぐ
      const lineStart = value.lastIndexOf("\n", selectionStart - 1) + 1;
      const [spaces] = value.slice(lineStart, selectionStart).match(/^[ \t]*/)!;
      if (spaces) {
        event.preventDefault();
        insertText(`\n${spaces}`);
      }
    }
  }

  return (
    <textarea
      {...props}
      rows={18}
      wrap="off"
      spellCheck={false}
      autoCapitalize="off"
      autoComplete="off"
      autoCorrect="off"
      onKeyDown={handleKeyDown}
      className="w-full resize-y rounded-lg border border-control bg-surface p-4 font-mono text-base leading-6 disabled:opacity-60 sm:text-sm sm:leading-6"
    />
  );
}

/** 「元に戻す」の履歴に残るように、値を書き換えずに入力として挿入する */
function insertText(text: string) {
  document.execCommand("insertText", false, text);
}
