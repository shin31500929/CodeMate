import { APIError, Sandbox } from "@vercel/sandbox";
import { z } from "zod";
import { getProgram, type GradableLanguage } from "./languages";
import { RUNNER_SOURCE, type RunnerJob, type RunResult } from "./runner";

const TIME_LIMIT_MS = 5_000;
const OUTPUT_LIMIT_BYTES = 256 * 1024;
const TOTAL_LIMIT_MS = 90_000;
const WORK_DIR = "/tmp/grading";

const resultsSchema = z.array(
  z.object({
    status: z.enum(["ok", "runtime_error", "timeout", "output_limit"]),
    stdout: z.string(),
    stderr: z.string(),
  }),
);

/** コードを実行できなかった理由のうち、利用者への案内を変えたいもの */
export class SandboxError extends Error {
  constructor(
    readonly reason: "not_configured" | "busy" | "failed",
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

/**
 * インターネットにつながらない使い捨ての仮想マシンで、入力ごとにプログラムを動かす。
 * 時間切れになると残りの入力は動かさないため、結果は入力より少ないことがある
 */
export async function runProgram({
  language,
  code,
  inputs,
}: {
  language: GradableLanguage;
  code: string;
  inputs: string[];
}): Promise<RunResult[]> {
  const credentials = getCredentials();
  const { fileName, command } = getProgram(language);
  const job: RunnerJob = {
    command,
    inputs,
    timeLimitMs: TIME_LIMIT_MS,
    outputLimitBytes: OUTPUT_LIMIT_BYTES,
  };

  let sandbox: Sandbox | undefined;
  try {
    sandbox = await Sandbox.create({
      ...credentials,
      region: "hnd1",
      resources: { vcpus: 1 },
      networkPolicy: "deny-all",
      persistent: false,
      timeout: TOTAL_LIMIT_MS + 30_000,
    });
    await sandbox.writeFiles([
      { path: `${WORK_DIR}/${fileName}`, content: code },
      { path: `${WORK_DIR}/runner.js`, content: RUNNER_SOURCE },
      { path: `${WORK_DIR}/job.json`, content: JSON.stringify(job) },
    ]);
    const run = await sandbox.runCommand({
      cmd: "node",
      args: ["runner.js"],
      cwd: WORK_DIR,
      env: { LANG: "C.UTF-8", PYTHONDONTWRITEBYTECODE: "1" },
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
  // 402は無料枠の使い切り、429は同時に使いすぎたとき
  if (status === 402 || status === 429 || status >= 500) return "busy";
  return "failed";
}
