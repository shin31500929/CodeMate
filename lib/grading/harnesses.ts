// サンドボックスの中で、提出されたコードをテスト1件ずつ動かすスクリプト。
// テストのinputは標準入力とinput.txtで、問題のgivenCodeはgiven.txtで受け取る。
// AIへの約束(lib/problems/prompt.ts)と揃える

/** 空のSQLiteで、テーブル定義、データ、提出されたSQLの順に実行し、最後のSELECTの結果を出力する */
export const SQL_HARNESS = String.raw`
import sqlite3
import sys

MAX_ROWS = 100000


def split_statements(sql):
    statement = ""
    for part in sql.split(";"):
        statement += part
        if sqlite3.complete_statement(statement + ";"):
            yield statement
            statement = ""
        else:
            statement += ";"
    if statement.strip("; \t\r\n"):
        yield statement.rstrip("; \t\r\n")


def format_value(value):
    if value is None:
        return ""
    if isinstance(value, float):
        text = format(value, ".15g")
        return text if any(c in text for c in ".en") else text + ".0"
    if isinstance(value, bytes):
        return value.decode("utf-8", "replace")
    return str(value)


def read(path):
    with open(path, encoding="utf-8") as file:
        return file.read()


db = sqlite3.connect(":memory:", isolation_level=None)
db.executescript(read("given.txt"))
db.executescript(sys.stdin.read())

rows = None
try:
    for statement in split_statements(read("main.sql")):
        cursor = db.execute(statement)
        result = cursor.fetchmany(MAX_ROWS)
        if cursor.description:
            rows = result
except (sqlite3.Error, sqlite3.Warning) as error:
    sys.exit(f"SQLのエラー: {error}")
if rows is None:
    sys.exit("結果を返すSELECT文がありません。")
for row in rows:
    print("|".join(map(format_value, row)))
`.trimStart();

/** 空のディレクトリにファイルを用意してから、提出されたコマンドを実行する */
export const SHELL_HARNESS = String.raw`
grading=$PWD
cd "$(mktemp -d)" || exit 1
if ! bash "$grading/input.txt" < /dev/null > /dev/null; then
  echo "ファイルを用意できませんでした。" >&2
  exit 1
fi
# grepは一致する行がないだけで1を返すため、終了コードは採点に使わない
bash "$grading/main.sh" < /dev/null
exit 0
`.trimStart();

/**
 * ページをブラウザで開き、標準入力のJavaScriptの式の値を出力する。
 * 引数は、HTMLのファイルと、headの最後に入れるCSSのファイル(省略可)。
 * 提出されたページのJavaScriptは、式の結果を偽れないように動かさない
 */
export const WEB_HARNESS = String.raw`
const fs = require("node:fs");
const { chromium } = require("/opt/grader/web/node_modules/playwright");

const [htmlFile, cssFile] = process.argv.slice(2);

(async () => {
  const browser = await chromium.launch({ args: ["--no-sandbox"] });
  const page = await browser.newPage({
    viewport: { width: 1280, height: 720 },
    javaScriptEnabled: false,
  });
  await page.setContent(fs.readFileSync(htmlFile, "utf8"));
  if (cssFile) {
    await page.evaluate((css) => {
      const style = document.createElement("style");
      style.textContent = css;
      document.head.append(style);
    }, fs.readFileSync(cssFile, "utf8"));
  }
  const expression = fs.readFileSync(0, "utf8");
  const value = await page.evaluate(
    async (source) => String(await (0, eval)(source)),
    expression,
  );
  console.log(value);
  await browser.close();
})().catch((error) => {
  console.error(error.message);
  process.exit(1);
});
`.trimStart();
