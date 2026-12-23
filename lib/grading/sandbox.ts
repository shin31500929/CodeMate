import { APIError, Sandbox } from "@vercel/sandbox";
import { z } from "zod";
import type { Language } from "@/lib/problems/options";
import { getProgram } from "./languages";
import { RUNNER_SOURCE, type RunnerJob, type RunResult } from "./runner";

const COMPILE_TIME_LIMIT_MS = 60_000;
const OUTPUT_LIMIT_BYTES = 256 * 1024;
const TOTAL_LIMIT_MS = 150_000;
const WORK_DIR = "/tmp/grading";

// scripts/install-languages.shと揃える
const ENV = {
  LANG: "C.UTF-8",
  PYTHONDONTWRITEBYTECODE: "1",
  GOCACHE: "/opt/grader/go-cache",
  GOTOOLCHAIN: "local",
  DOTNET_CLI_HOME: "/opt/grader/dotnet-home",
  DOTNET_CLI_TELEMETRY_OPTOUT: "1",
  DOTNET_NOLOGO: "1",
  PLAYWRIGHT_BROWSERS_PATH: "/opt/grader/browsers",
};

const resultsSchema = z.array(
  z.object({
    status: z.enum([
      "ok",
      "compile_error",
      "runtime_error",
      "timeout",
      "output_limit",
    ]),
    stdout: z.string(),
    stderr: z.string(),
  }),
);

/** コードを実行できなかった理由のうち、利用者への案内を変えたいもの */
export class SandboxError extends Error {
  constructor(
    readonly reason: "not_configured" | "not_prepared" | "busy" | "failed",
    options?: ErrorOptions,
  ) {
    super(`Sandbox failed: ${reason}`, options);
    this.name = "SandboxError";
  }
}

function getCredentials() {
  const {
    VERCEL_TOKEN: token,
    VERCEL_TEAM_ID: teamId,
    VERCEL_PROJECT_ID: projectId,
  } = process.env;
  if (token && teamId && projectId) return { token, teamId, projectId };
  // Vercelで公開したときは、SDKが自動で認証する
  if (process.env.VERCEL) return {};
  throw new SandboxError("not_configured");
}

function getSnapshotSource() {
  const snapshotId = process.env.VERCEL_SANDBOX_SNAPSHOT_ID;
  if (!snapshotId) throw new SandboxError("not_prepared");
  return { source: { type: "snapshot" as const, snapshotId } };
}

/**
 * インターネットにつながらない使い捨ての仮想マシンで、入力ごとにプログラムを動かす。
 * 時間切れになると残りの入力は動かさないため、結果は入力より少ないことがある
 */
export async function runProgram({
  language,
  code,
  givenCode,
  inputs,
}: {
  language: Language;
  code: string;
  givenCode: string;
  inputs: string[];
}): Promise<RunResult[]> {
  const credentials = getCredentials();
  const { fileName, harness, compile, command, timeLimitSeconds, needsSnapshot } =
    getProgram(language);
  const snapshot = needsSnapshot ? getSnapshotSource() : {};
  const job: RunnerJob = {
    compile,
    command,
    inputs,
    compileTimeLimitMs: COMPILE_TIME_LIMIT_MS,
    timeLimitMs: timeLimitSeconds * 1000,
    outputLimitBytes: OUTPUT_LIMIT_BYTES,
  };

  let sandbox: Sandbox | undefined;
  try {
    sandbox = await Sandbox.create({
      ...credentials,
      ...snapshot,
      // スナップショットと同じリージョンにする
      region: "hnd1",
      // コンパイラやブラウザは、メモリを多く使う
      resources: { vcpus: needsSnapshot ? 2 : 1 },
      networkPolicy: "deny-all",
      persistent: false,
      timeout: TOTAL_LIMIT_MS + 30_000,
    });
    await sandbox.writeFiles([
      { path: `${WORK_DIR}/${fileName}`, content: code },
      { path: `${WORK_DIR}/given.txt`, content: givenCode },
      ...(harness
        ? [{ path: `${WORK_DIR}/${harness.fileName}`, content: harness.source }]
        : []),
      { path: `${WORK_DIR}/runner.js`, content: RUNNER_SOURCE },
      { path: `${WORK_DIR}/job.json`, content: JSON.stringify(job) },
    ]);
    const run = await sandbox.runCommand({
      cmd: "node",
      args: ["runner.js"],
      cwd: WORK_DIR,
      env: ENV,
      timeoutMs: TOTAL_LIMIT_MS,
    });
    if (run.exitCode !== 0) {
      throw new Error(`Runner exited with ${run.exitCode}: ${await run.stderr()}`);
    }
    return resultsSchema.parse(JSON.parse(await run.stdout()));
  } catch (error) {
    throw new SandboxError(getReason(error), { cause: error });
  } finally {
    // 止め忘れても、timeoutで自動的に止まる
    await sandbox?.stop().catch((error) => console.error(error));
  }
}

function getReason(error: unknown): SandboxError["reason"] {
  if (!(error instanceof APIError)) return "failed";
  const { status } = error.response;
  if (status === 401 || status === 403) return "not_configured";
  // スナップショットが削除されたか、期限が切れたとき
  if (status === 404 || status === 410) return "not_prepared";
  // 402は無料枠の使い切り、429は同時に使いすぎたとき
  if (status === 402 || status === 429 || status >= 500) return "busy";
  return "failed";
}
