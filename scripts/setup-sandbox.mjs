// 採点に使う言語を入れた仮想マシンを作り、スナップショットとして保存する。
// 使い方: npm run sandbox:setup
import { readFile } from "node:fs/promises";
import nextEnv from "@next/env";
import { Sandbox } from "@vercel/sandbox";

nextEnv.loadEnvConfig(process.cwd());

const {
  VERCEL_TOKEN: token,
  VERCEL_TEAM_ID: teamId,
  VERCEL_PROJECT_ID: projectId,
} = process.env;
if (!token || !teamId || !projectId) {
  console.error(
    ".env.localに、VERCEL_TOKEN、VERCEL_TEAM_ID、VERCEL_PROJECT_IDを設定してください。",
  );
  process.exit(1);
}

const script = await readFile(
  new URL("./install-languages.sh", import.meta.url),
  "utf8",
);

console.log("仮想マシンに言語を入れています。10分ほどかかることがあります。");
const sandbox = await Sandbox.create({
  token,
  teamId,
  projectId,
  // スナップショットは同じリージョンでしか使えない。lib/grading/sandbox.tsと揃える
  region: "hnd1",
  resources: { vcpus: 4 },
  persistent: false,
  timeout: 40 * 60 * 1000,
});

try {
  await sandbox.writeFiles([
    { path: "/tmp/install-languages.sh", content: script },
  ]);
  const install = await sandbox.runCommand({
    cmd: "bash",
    args: ["/tmp/install-languages.sh"],
    sudo: true,
    stdout: process.stdout,
    stderr: process.stderr,
  });
  if (install.exitCode !== 0) {
    throw new Error(`インストールに失敗しました(終了コード ${install.exitCode})`);
  }

  console.log("スナップショットを保存しています。");
  const { snapshotId } = await sandbox.snapshot({ expiration: 0 });
  console.log(
    `\n完了しました。次の行を.env.localに設定してください。\n\nVERCEL_SANDBOX_SNAPSHOT_ID=${snapshotId}`,
  );
} catch (error) {
  await sandbox.stop().catch(() => {});
  console.error(error);
  process.exit(1);
}
