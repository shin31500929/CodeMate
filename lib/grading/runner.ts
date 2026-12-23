/** 1つのテストで1つのプログラムを動かした結果 */
export type RunResult = {
  status: "ok" | "runtime_error" | "timeout" | "output_limit";
  stdout: string;
  stderr: string;
};

/** サンドボックスのrunner.jsに渡す内容 */
export type RunnerJob = {
  command: readonly string[];
  inputs: string[];
  timeLimitMs: number;
  outputLimitBytes: number;
};

/**
 * サンドボックスの中で動かすスクリプト。入力ごとにプログラムを動かし、結果をJSONで出力する。
 *
 * 期待する出力は、提出されたコードから読めないように、サンドボックスには渡さない。
 * まだ使っていない入力も、プログラムを動かす前にファイルを消して読めないようにする。
 * 標準入力は、/dev/stdinを開くコードも動くように、パイプではなくファイルで渡す。
 */
export const RUNNER_SOURCE = `
const fs = require("node:fs");
const { spawnSync } = require("node:child_process");

const job = JSON.parse(fs.readFileSync("job.json", "utf8"));
fs.unlinkSync("job.json");
const [file, ...args] = job.command;
const results = [];

for (const input of job.inputs) {
  fs.rmSync("input.txt", { recursive: true, force: true });
  fs.writeFileSync("input.txt", input);
  const stdin = fs.openSync("input.txt", "r");
  const run = spawnSync(file, args, {
    stdio: [stdin, "pipe", "pipe"],
    timeout: job.timeLimitMs,
    killSignal: "SIGKILL",
    maxBuffer: job.outputLimitBytes,
  });
  fs.closeSync(stdin);

  let status = "runtime_error";
  if (run.error && run.error.code === "ETIMEDOUT") status = "timeout";
  else if (run.error && run.error.code === "ENOBUFS") status = "output_limit";
  else if (run.error) throw run.error;
  else if (run.status === 0) status = "ok";

  results.push({
    status,
    stdout: run.stdout.toString("utf8"),
    stderr: run.stderr.toString("utf8"),
  });
  // 終わらないコードで実行時間を使い切らないように、残りは動かさない
  if (status === "timeout") break;
}

process.stdout.write(JSON.stringify(results));
`;
