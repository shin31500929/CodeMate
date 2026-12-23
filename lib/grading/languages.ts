import type { Language } from "@/lib/problems/options";
import { SHELL_HARNESS, SQL_HARNESS, WEB_HARNESS } from "./harnesses";

export type Program = {
  /** 提出されたコードを保存するファイル名 */
  fileName: string;
  /** 採点を助けるスクリプト */
  harness?: { fileName: string; source: string };
  compile?: readonly string[];
  command: readonly string[];
  timeLimitSeconds: number;
  /**
   * scripts/install-languages.shで言語を入れた環境が必要かどうか。
   * falseなら、Vercel Sandboxの標準の環境で動く
   */
  needsSnapshot: boolean;
};

const DEFAULTS = { timeLimitSeconds: 5, needsSnapshot: true };

const WEB = {
  ...DEFAULTS,
  harness: { fileName: "web.js", source: WEB_HARNESS },
  // ブラウザの起動にかかる時間を含む
  timeLimitSeconds: 15,
};

// 再帰の深い解答も動くように、スタックを広げる
const JAVA = ["java", "-Xss64m"];

const PROGRAMS: Record<Language, Program> = {
  python: {
    ...DEFAULTS,
    fileName: "main.py",
    command: ["python3", "main.py"],
    needsSnapshot: false,
  },
  javascript: {
    ...DEFAULTS,
    fileName: "main.js",
    command: ["node", "main.js"],
    needsSnapshot: false,
  },
  // 型の記述は、Node.jsが取り除いてから実行する。型の誤りは調べない
  typescript: {
    ...DEFAULTS,
    fileName: "main.ts",
    command: ["node", "main.ts"],
    needsSnapshot: false,
  },
  c: {
    ...DEFAULTS,
    fileName: "main.c",
    compile: ["gcc", "-std=c17", "-O2", "-o", "main", "main.c", "-lm"],
    command: ["./main"],
  },
  cpp: {
    ...DEFAULTS,
    fileName: "main.cpp",
    compile: ["g++", "-std=c++17", "-O2", "-o", "main", "main.cpp"],
    command: ["./main"],
  },
  java: {
    ...DEFAULTS,
    fileName: "Main.java",
    compile: ["javac", "-encoding", "UTF-8", "Main.java"],
    command: [...JAVA, "Main"],
  },
  csharp: {
    ...DEFAULTS,
    fileName: "Program.cs",
    compile: [
      "bash",
      "-c",
      "cp Program.cs /opt/grader/csharp/ && dotnet build /opt/grader/csharp --no-restore --disable-build-servers -v quiet '-clp:NoSummary;ErrorsOnly' -o out",
    ],
    command: ["dotnet", "out/main.dll"],
  },
  go: {
    ...DEFAULTS,
    fileName: "main.go",
    compile: ["go", "build", "-o", "main", "main.go"],
    command: ["./main"],
  },
  php: {
    ...DEFAULTS,
    fileName: "main.php",
    command: ["php", "-d", "display_errors=stderr", "-d", "log_errors=0", "main.php"],
  },
  rust: {
    ...DEFAULTS,
    fileName: "main.rs",
    compile: ["rustc", "--edition", "2021", "-O", "-o", "main", "main.rs"],
    command: ["./main"],
  },
  html: { ...WEB, fileName: "main.html", command: ["node", "web.js", "main.html"] },
  css: { ...WEB, fileName: "main.css", command: ["node", "web.js", "given.txt", "main.css"] },
  sql: {
    ...DEFAULTS,
    fileName: "main.sql",
    harness: { fileName: "sql.py", source: SQL_HARNESS },
    command: ["python3", "sql.py"],
    needsSnapshot: false,
  },
  kotlin: {
    ...DEFAULTS,
    fileName: "main.kt",
    compile: [
      "/opt/grader/kotlinc/bin/kotlinc",
      "main.kt",
      "-include-runtime",
      "-d",
      "main.jar",
    ],
    command: [...JAVA, "-jar", "main.jar"],
  },
  swift: {
    ...DEFAULTS,
    fileName: "main.swift",
    compile: ["swiftc", "-O", "-o", "main", "main.swift"],
    command: ["./main"],
  },
  shell: {
    ...DEFAULTS,
    fileName: "main.sh",
    harness: { fileName: "shell.sh", source: SHELL_HARNESS },
    command: ["bash", "shell.sh"],
    needsSnapshot: false,
  },
};

export function getProgram(language: Language) {
  return PROGRAMS[language];
}
