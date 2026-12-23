# Generate Assignment

AIが生成する問題を解きながら、プログラミングを学べるWebアプリです。わからない問題があったときは、その言語の問題を解いた実績のある人を見つけられます。

> **開発状況:** 開発の初期段階です。Googleログイン、AIによる問題の生成、コードの自動採点とラベルの獲得まで実装済みで、そのほかの機能はこれから実装する予定です。

## 機能

- [x] **Googleログイン:** Googleアカウントでログインできます。
- [x] **AIによる問題の生成:** 言語とレベルを選ぶと、AIがプログラミングの問題を生成します。レベルは1〜5の5段階です。対応言語は、Python、JavaScript、TypeScript、C、C++、Java、C#、Go、PHP、Rust、HTML、CSS、SQL、Kotlin、Swift、シェルコマンドです。
- [x] **コードの自動採点:** 提出したコードをテストで実行し、正解かどうかを判定します。16言語すべてに対応しています。
- [ ] **AIの段階的なヒント:** 問題がわからないときに、AIが少しずつヒントを出します。
- [x] **レベル付きラベルの獲得:** AIが生成した問題を解くと、「Python Lv.3」のように、その言語とレベルのラベルを獲得できます。
- [ ] **ラベルを持つ人の紹介:** ヒントを見ても解けなかったときに、その問題のラベルを持っている人を一覧で表示します。
- [x] **問題の公開:** 作った問題は、はじめは自分だけが見られます。自分が正解すると、「みんなの問題」に載り、ほかの人も解けるようになります。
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
- [Vercel Sandbox](https://vercel.com/docs/sandbox)(提出されたコードの実行)

提出されたコードは、インターネットにつながらない使い捨ての仮想マシンで動かします。期待する出力は仮想マシンに渡さず、アプリのサーバーで比べます。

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

### 5. コードの実行環境を設定する

採点には、[Vercel](https://vercel.com/)のアカウントが必要です。無料のHobbyプランで使えます。

1. 次のコマンドでログインし、画面の案内に沿って新しいプロジェクトを作ります。

   ```bash
   npx vercel@latest link
   ```

2. 作成された`.vercel/project.json`の`orgId`を`VERCEL_TEAM_ID`に、`projectId`を`VERCEL_PROJECT_ID`に設定します。
3. Vercelの[Tokens](https://vercel.com/account/settings/tokens)のページで、対象を同じチームにしたトークンを作成し、`VERCEL_TOKEN`に設定します。

この3つで、Python、JavaScript、TypeScript、SQL、シェルコマンドを採点できます。ほかの11言語も採点するには、続けて実行環境を用意します。

4. 次のコマンドを実行します。仮想マシンにコンパイラやブラウザを入れて、スナップショットとして保存します。10分ほどかかることがあります。

   ```bash
   npm run sandbox:setup
   ```

5. 最後に表示された値を`VERCEL_SANDBOX_SNAPSHOT_ID`に設定します。

入れる言語や版は`scripts/install-languages.sh`で決めています。変えたときは、もう一度実行して値を差し替えます。スナップショットは約6GBで、Hobbyプランの保存枠は15GBです。使わなくなったものは、Vercelの管理画面から削除してください。

Hobbyプランの無料枠は、仮想マシンの作成が月5,000回、CPU時間が月5時間です。使い切っても課金はされず、次の期間まで採点が止まります。採点は1回につき1台、確認の済んでいない問題では、はじめに1台多く使います。1人が24時間に提出できるのは50回までで、上限は`app/problems/[id]/actions.ts`の`DAILY_LIMIT`で変えられます。Vercelで公開したときは、認証の3つの設定は不要で、`VERCEL_SANDBOX_SNAPSHOT_ID`だけを設定します。設定しなくても、採点以外は動作します。

### 6. テーブルを作成して起動する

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
| `npm run sandbox:setup` | 採点に使う言語の実行環境を用意する |
