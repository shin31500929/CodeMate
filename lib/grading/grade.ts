import type { TestCase } from "@/lib/problems/generate";
import type { Language } from "@/lib/problems/options";
import { runProgram } from "./sandbox";

const DISPLAY_LIMIT = 4_000;
const MIN_SAMPLE_TESTS = 1;
const MIN_HIDDEN_TESTS = 3;

export type TestStatus =
  | "passed"
  | "wrong_answer"
  | "compile_error"
  | "runtime_error"
  | "timeout"
  | "output_limit"
  | "skipped";

/** テスト1件の結果。採点用のテストでは、中身がわからないようにstatusだけにする */
export type TestResult = {
  hidden: boolean;
  status: TestStatus;
  stdout?: string;
  stderr?: string;
};

type Tests = { sampleTests: TestCase[]; hiddenTests: TestCase[] };

type GradingInput = Tests & { language: Language; givenCode: string };

export async function gradeSubmission({
  language,
  code,
  givenCode,
  sampleTests,
  hiddenTests,
}: GradingInput & { code: string }): Promise<TestResult[]> {
  const tests = [...sampleTests, ...hiddenTests];
  const runs = await runProgram({
    language,
    code,
    givenCode,
    inputs: tests.map((test) => test.input),
  });

  return tests.map((test, index) => {
    const hidden = index >= sampleTests.length;
    const run = runs.at(index);
    if (!run) return { hidden, status: "skipped" };

    let status: TestStatus;
    if (run.status !== "ok") status = run.status;
    else if (isSameOutput(run.stdout, test.expectedOutput)) status = "passed";
    else status = "wrong_answer";

    if (hidden) return { hidden, status };
    return {
      hidden,
      status,
      stdout: toDisplayText(run.stdout),
      stderr: toDisplayText(run.stderr),
    };
  });
}

/**
 * AIが書いた期待する出力は間違っていることがあるため、模範解答を実行して確かめる。
 * 両方が一致したテストだけを返す。足りなくなったときは、出題に使えないのでnullを返す
 */
export async function verifyTests({
  language,
  referenceSolution,
  givenCode,
  sampleTests,
  hiddenTests,
}: GradingInput & { referenceSolution: string }): Promise<Tests | null> {
  const results = await gradeSubmission({
    language,
    code: referenceSolution,
    givenCode,
    sampleTests,
    hiddenTests,
  });
  const isPassed = (index: number) => results[index].status === "passed";
  const verified = {
    sampleTests: sampleTests.filter((_, index) => isPassed(index)),
    hiddenTests: hiddenTests.filter((_, index) =>
      isPassed(sampleTests.length + index),
    ),
  };
  return verified.sampleTests.length >= MIN_SAMPLE_TESTS &&
    verified.hiddenTests.length >= MIN_HIDDEN_TESTS
    ? verified
    : null;
}

/** 行末と末尾の空白の違いは無視する */
function isSameOutput(actual: string, expected: string) {
  return normalizeOutput(actual) === normalizeOutput(expected);
}

function normalizeOutput(output: string) {
  return output.replace(/[^\S\n]+$/gm, "").trimEnd();
}

/** 長すぎる出力を切り詰め、PostgreSQLに保存できない文字を置き換える */
function toDisplayText(text: string) {
  const shortened =
    text.length > DISPLAY_LIMIT ? `${text.slice(0, DISPLAY_LIMIT)}\n…` : text;
  return shortened.replaceAll("\0", "\uFFFD").toWellFormed();
}
