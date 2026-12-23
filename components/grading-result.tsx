import { CodeBlock } from "@/components/code-block";
import { LabelBadge } from "@/components/label-badge";
import type { TestResult, TestStatus } from "@/lib/grading/grade";
import type { Language, Level } from "@/lib/problems/options";

const STATUS_NAMES: Record<TestStatus, string> = {
  passed: "正解",
  wrong_answer: "不正解",
  runtime_error: "実行時エラー",
  timeout: "時間切れ(5秒)",
  output_limit: "出力が多すぎます",
  skipped: "未実行",
};

type Props = {
  results: TestResult[];
  labelEarned: boolean;
  published: boolean;
  language: Language;
  level: Level;
};

export function GradingResult({
  results,
  labelEarned,
  published,
  language,
  level,
}: Props) {
  const passedCount = results.filter(({ status }) => status === "passed").length;
  const passed = passedCount === results.length;
  const samples = results.filter(({ hidden }) => !hidden);
  const tests = results.map((result, index) => ({
    ...result,
    name: result.hidden
      ? `採点用のテスト ${index - samples.length + 1}`
      : `入出力例 ${index + 1}`,
  }));

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-2">
        <h2
          className={`text-lg font-semibold ${passed ? "text-success" : "text-danger"}`}
        >
          {passed ? "正解です" : "まだ正解ではありません"}
        </h2>
        <p className="text-sm text-muted">
          {results.length}件のテストのうち、{passedCount}件に通りました。
        </p>
      </div>

      {labelEarned && (
        <p className="flex flex-wrap items-center gap-3">
          <LabelBadge language={language} level={level} />
          新しいラベルを獲得しました。
        </p>
      )}
      {published && (
        <p className="text-sm leading-6 text-muted">
          この問題は、ほかの人も見られるようになりました。
        </p>
      )}

      <ul className="divide-y divide-line border-y border-line">
        {tests.map(({ name, status, stdout, stderr }) => (
          <li key={name} className="flex flex-col gap-3 py-3">
            <p className="flex items-center justify-between gap-4 text-sm">
              {name}
              <span
                className={
                  status === "passed"
                    ? "text-success"
                    : status === "skipped"
                      ? "text-muted"
                      : "text-danger"
                }
              >
                {STATUS_NAMES[status]}
              </span>
            </p>
            {status !== "passed" && stdout !== undefined && (
              <CodeBlock label="あなたの出力" code={stdout || "(なし)"} />
            )}
            {status !== "passed" && stderr && (
              <CodeBlock label="エラーの内容" code={stderr} />
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}
