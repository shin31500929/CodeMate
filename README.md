# Generate Assignment

AIが生成する問題を解きながら、プログラミングを学べるWebアプリです。わからない問題があったときは、その言語の問題を解いた実績のある人を見つけられます。

> **開発状況:** 開発の初期段階です。GoogleログインとAIによる問題の生成まで実装済みで、そのほかの機能はこれから実装する予定です。

## 機能

- [x] **Googleログイン:** Googleアカウントでログインできます。
- [x] **AIによる問題の生成:** 言語とレベルを選ぶと、AIがプログラミングの問題を生成します。レベルは1〜5の5段階です。対応言語は、Python、JavaScript、TypeScript、C、C++、Java、C#、Go、PHP、Rust、HTML、CSS、SQL、Kotlin、Swift、シェルコマンドです。
- [ ] **コードの自動採点:** 提出したコードをテストで実行し、正解かどうかを判定します。
- [ ] **AIの段階的なヒント:** 問題がわからないときに、AIが少しずつヒントを出します。
- [ ] **レベル付きラベルの獲得:** AIが生成した問題を解くと、「Python Lv.3」のように、その言語とレベルのラベルを獲得できます。
- [ ] **ラベルを持つ人の紹介:** ヒントを見ても解けなかったときに、その問題のラベルを持っている人を一覧で表示します。
- [ ] **問題の公開:** 作った問題は、はじめは自分だけが見られます。自分が正解すると、ほかの人も見られるようになります。
- [ ] **公開範囲の設定:** 一覧に表示されるのは、「教えてもよい」と設定した人だけです。
- [ ] **質問機能:** 一覧に表示された人に、アプリ内で質問できます。

### 利用の流れ

1. Googleアカウントでログインする
2. AIが生成した問題に取り組み、コードを提出する
3. 自動採点で正解になると、その言語とレベルのラベルを獲得する
4. わからない場合は、AIのヒントを段階的に見る
5. それでも解けない場合は、その問題のラベルを持ち、「教えてもよい」と設定している人の一覧から相手を選んで質問する

## 技術構成

- [Next.js](https://nextjs.org/) 16(App Router)
- [React](https://react.dev/) 19
- [TypeScript](https://www.typescriptlang.org/) 5
- [Tailwind CSS](https://tailwindcss.com/) 4
- [Better Auth](https://better-auth.com/)(Googleログインとセッション管理)
- [PostgreSQL](https://www.postgresql.org/)と[Drizzle ORM](https://orm.drizzle.team/)(データベース)
- [Claude API](https://platform.claude.com/docs/)(問題の生成)

コードの実行環境は未定です。

## 開発環境のセットアップ

Node.js 20.9以上が必要です。

```bash
git clone https://github.com/shin31500929/generate-assignment.git
cd generate-assignment
npm install
cp .env.example .env.local
```

続けて、以下の手順で`.env.local`に値を設定します。`.env.local`は秘密情報を含むため、Gitにコミットしないでください。

### 1. データベースを用意する

PostgreSQLのデータベースを1つ用意し、接続文字列を`DATABASE_URL`に設定します。手元にPostgreSQLがない場合は、[Neon](https://neon.com/)の無料プランでも用意できます。Neonでは、プロジェクトの「Connect」を押すと接続文字列が表示されます。

### 2. 秘密の値を生成する

次のコマンドで表示された値を、`BETTER_AUTH_SECRET`に設定します。

```bash
npx auth@latest secret
```

### 3. GoogleのOAuthクライアントを作成する

1. [Google Auth Platform](https://console.cloud.google.com/auth/overview)を開き、プロジェクトを作成または選択します。
2. 初回は「スタートガイド」を押し、アプリ名、ユーザーサポートメール、連絡先情報を入力します。「対象」では「外部」を選びます。
3. 「対象」のページの「テストユーザー」で「ユーザーを追加」を押し、自分のGoogleアカウントを追加します。
4. 「クライアント」のページで「クライアントを作成」を押し、種類に「ウェブ アプリケーション」を選びます。
5. 「承認済みのリダイレクトURI」に`http://localhost:3000/api/auth/callback/google`を追加して作成します。
6. 表示されたクライアントIDを`GOOGLE_CLIENT_ID`に、クライアントシークレットを`GOOGLE_CLIENT_SECRET`に設定します。シークレットは作成時にしか表示されません。

公開環境では、`BETTER_AUTH_URL`を公開先のURLに変え、そのURLに`/api/auth/callback/google`を付けたものもリダイレクトURIに追加します。

### 4. Claude APIのキーを設定する

1. [Claude Console](https://platform.claude.com/)にログインし、支払い方法を設定します。
2. 「API keys」のページでキーを作成し、`ANTHROPIC_API_KEY`に設定します。

APIは、使った分だけ料金がかかります。使いすぎを防ぐため、1人が24時間に生成できる問題は20問までにしています。上限は`app/problems/actions.ts`の`DAILY_LIMIT`で変えられます。キーを設定しなくても、問題の生成以外は動作します。

### 5. テーブルを作成して起動する

```bash
npm run db:migrate
npm run dev
```

ブラウザで <http://localhost:3000> を開き、「Googleでログイン」を押すと動作を確認できます。

## コマンド

| コマンド | 内容 |
| --- | --- |
| `npm run dev` | 開発サーバーを起動する |
| `npm run build` | 本番用にビルドする |
| `npm run start` | ビルドしたアプリを起動する |
| `npm run lint` | ESLintでコードを検査する |
| `npm run db:generate` | `lib/db/schema.ts`の変更からマイグレーションを作成する |
| `npm run db:migrate` | マイグレーションをデータベースに適用する |
