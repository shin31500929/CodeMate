import { type GradingType, type Language, LANGUAGES, type Level } from "./options";

const COMMON_PROMPT = `あなたは、プログラミング学習アプリの問題を作る出題者です。学習者が自分でコードを書いて解く問題を、日本語で1問作ります。

解答は自動で採点されます。どの言語でも、次の条件を守ってください。

- どのテストにも、正しい結果がただ1つに決まるようにする。順序や小数の桁数などで答えが分かれる場合は、outputFormatで指定する。
- ネットワーク、現在時刻、乱数、実行環境によって変わる値は使わない。
- テストのexpectedOutputは、模範解答を1件ずつ頭の中で実行して確かめる。手で確かめきれない大きなデータは使わない。
- テストのinputは、問題に書いた形式と制約を必ず守る。
- hiddenTestsには、最小の値や境界の値など、間違えやすい場合を含める。sampleTestsと同じテストは入れない。
- 問題文に書いていない条件を、hiddenTestsで確かめない。

starterCodeには、書き始めに必要な部分と、解答を書く場所を示すコメントだけを書きます。解き方のヒントは書きません。

文章はそのまま画面に表示されます。Markdownの記法は使わず、段落は改行で区切ってください。sampleTestsとgivenCodeは別に表示されるので、問題文には書き写さないでください。`;

const GRADING_PROMPTS: Record<GradingType, string> = {
  program: `採点では、提出されたプログラムに標準入力を渡し、標準出力を期待する出力と比べます。行末と末尾の空白の違いは無視します。

- 標準入力から読み、標準出力に書くだけで解ける問題にする。ファイルは使わない。
- inputFormat: 標準入力の形式と、値の範囲などの制約。
- outputFormat: 標準出力の形式。
- givenCode: 使わないので、空文字列にする。
- starterCode: 入力を読み込む部分を含める。
- テストのinput: 標準入力に渡す内容。expectedOutput: 期待する標準出力。`,

  sql: `採点では、空のSQLite 3のデータベースで、givenCode、テストのinput、提出されたSQLの順に実行し、最後のSELECTの結果を比べます。

- SQLite 3で動くSQLにする。結果が1つに決まるように、行の並び順と列の順番をoutputFormatで必ず指定する。
- 解答は、最後に1つのSELECTで結果を返すものにする。INSERTやUPDATEなどを練習する問題では、その後に実行するSELECTも問題文で指定する。
- inputFormat: テーブルと列の説明、データの制約。
- outputFormat: 結果の列と並び順。
- givenCode: CREATE TABLE文。データは入れない。
- テストのinput: データを入れるINSERT文。expectedOutput: 結果の行。列は「|」、行は改行で区切り、列名は書かない。NULLは空文字列にする。`,

  shell: `採点では、空の作業ディレクトリでテストのinputをbashで実行してファイルを用意し、同じディレクトリで提出されたコマンドをbashで実行して、標準出力を比べます。行末と末尾の空白の違いは無視します。

- Linuxのbash、GNU coreutils、grep、sed、awk、findだけで解ける問題にする。ロケールはC.UTF-8とする。
- 作業ディレクトリの外のファイル、管理者の権限、所有者や更新日時は使わない。
- ファイルの作成や移動を練習する問題では、結果を標準出力に表示するところまでを問題に含める。
- inputFormat: 用意されるファイルとその中身の説明。
- outputFormat: 標準出力の形式。
- givenCode: 使わないので、空文字列にする。
- テストのinput: ファイルを用意するbashのコマンド。標準出力には何も書かない。expectedOutput: 期待する標準出力。`,

  web: `採点では、完成したページをブラウザ(Chromium、幅1280px、高さ720px)で開き、テストのinputに書いたJavaScriptの式を評価して、その値を文字列にしたものを比べます。

- 見た目の好みではなく、要素や属性、計算後のスタイルなど、式で正確に確かめられる条件を問題にする。
- 正しい書き方が複数あるときは、どれでも正解になる式にする。フォントや環境で変わる大きさは確かめない。
- 色はgetComputedStyleが返す形(例: rgb(255, 0, 0))で比べる。
- 外部の画像、フォント、スタイルシート、JavaScriptは使わない。
- inputFormat: 前提となるページの説明や、使う要素とクラス名。
- outputFormat: 完成したページが満たす条件。テストで確かめることを、すべて文章で書く。
- テストのinput: 値を1つ返すJavaScriptの式。expectedOutput: 期待する値の文字列。`,
};

const LEVEL_GUIDES: Record<GradingType, Record<Level, string>> = {
  program: {
    1: "プログラミングを始めたばかりの人向け。入出力、変数、四則演算、簡単な条件分岐だけで解ける。",
    2: "基本文法を学んだ人向け。繰り返し、配列、文字列操作、関数を組み合わせて解ける。",
    3: "基本に慣れた人向け。連想配列、ソート、探索、再帰など、データ構造やアルゴリズムの選択が必要。",
    4: "実力のある人向け。動的計画法、グラフ探索、二分探索など、計算量を意識した工夫が必要。",
    5: "上級者向け。複数のアルゴリズムやデータ構造を組み合わせる、深い考察が必要。",
  },
  sql: {
    1: "SQLを始めたばかりの人向け。1つのテーブルのSELECT、WHERE、ORDER BYだけで解ける。",
    2: "基本を学んだ人向け。集計関数、GROUP BY、HAVING、簡単なJOINで解ける。",
    3: "基本に慣れた人向け。複数のテーブルのJOIN、サブクエリ、CASEの組み合わせが必要。",
    4: "実力のある人向け。ウィンドウ関数、CTE、相関サブクエリの使い分けが必要。",
    5: "上級者向け。再帰CTEや、連続する区間の検出など、複数の手法を組み合わせる深い考察が必要。",
  },
  shell: {
    1: "コマンドを始めたばかりの人向け。ls、cat、head、wcなど、1つのコマンドで解ける。",
    2: "基本を学んだ人向け。grep、sort、uniq、cutなどをパイプでつないで解ける。",
    3: "基本に慣れた人向け。find、sed、awk、xargsと正規表現の組み合わせが必要。",
    4: "実力のある人向け。awkでの集計や、複数のファイルの突き合わせ、ループが必要。",
    5: "上級者向け。複数の加工や例外への対応を組み合わせる、深い考察が必要。",
  },
  web: {
    1: "始めたばかりの人向け。基本的な要素や、文字色、余白などの基本的な指定だけで解ける。",
    2: "基本を学んだ人向け。リスト、表、リンク、クラス指定など、複数の要素や指定を組み合わせて解ける。",
    3: "基本に慣れた人向け。HTMLではフォームや意味に合った要素の選択、CSSではFlexboxや詳細度の理解が必要。",
    4: "実力のある人向け。HTMLではアクセシビリティや入力の検証、CSSではGridや疑似クラス、カスタムプロパティの活用が必要。",
    5: "上級者向け。複雑な構造や条件を、複数の手法を組み合わせて正確に満たす、深い考察が必要。",
  },
};

const LANGUAGE_GUIDES: Record<Language, string> = {
  python: "Python 3の標準ライブラリだけを使う。",
  javascript: "Node.jsで動かす。標準モジュールだけを使い、CommonJSで書く。",
  typescript:
    "Node.jsで動かす。標準モジュールだけを使い、enumやnamespaceは使わない。",
  c: "C17で書き、標準ライブラリだけを使う。",
  cpp: "C++17で書き、標準ライブラリだけを使う。",
  java: "クラス名はMainとし、packageは宣言しない。標準ライブラリだけを使う。",
  csharp: ".NETのコンソールアプリとして1ファイルで書き、標準ライブラリだけを使う。",
  go: "package mainの1ファイルで書き、標準ライブラリだけを使う。",
  php: "PHP 8のコマンドラインで動かす。<?phpから書き始め、標準の関数だけを使う。",
  rust: "Rust 2021の1ファイルで書き、標準ライブラリだけを使う。",
  html: "学習者は、完成したHTML文書を1つ提出する。CSSやJavaScriptを書かなくても解ける問題にする。givenCodeは空文字列にする。",
  css: "学習者は、CSSだけを提出する。givenCodeには、CSSを当てるHTML文書を書く。提出されたCSSは、その文書のheadの最後にstyle要素として入る。",
  sql: "標準的なSQLを優先し、SQLiteだけの機能は必要なときだけ使う。",
  kotlin: "Kotlin/JVMで動かす。fun main()から始まる1ファイルで書き、標準ライブラリだけを使う。",
  swift: "Linuxで動かす。1ファイルで書き、標準ライブラリとFoundationだけを使う。",
  shell: "学習者は、1行のコマンドか短いbashスクリプトを提出する。",
};

export function buildPrompt({
  language,
  level,
  recentTitles,
}: {
  language: Language;
  level: Level;
  recentTitles: string[];
}) {
  const { name, grading } = LANGUAGES[language];
  const user = [
    `言語: ${name}。${LANGUAGE_GUIDES[language]}`,
    `レベル: ${level}(5段階)。${LEVEL_GUIDES[grading][level]}`,
  ];
  if (recentTitles.length > 0) {
    user.push(
      `この学習者には、次の題名の問題を出題済みです。題材も解き方も違う問題にしてください。\n${recentTitles.map((title) => `- ${title}`).join("\n")}`,
    );
  }
  return {
    system: `${COMMON_PROMPT}\n\n${GRADING_PROMPTS[grading]}`,
    user: user.join("\n\n"),
  };
}
