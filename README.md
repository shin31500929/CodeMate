# Generate Assignment

AIが生成する問題を解きながら、プログラミングを学べるWebアプリです。わからない問題があったときは、その言語の問題を解いた実績のある人を見つけられます。

> **開発状況:** 開発の初期段階です。現在はNext.jsの初期画面のみで、以下の機能はすべてこれから実装する予定です。

## 予定している機能

- [ ] **Googleログイン:** Googleアカウントでログインできます。
- [ ] **AIによる問題の生成:** AIがプログラミングの問題を生成します。レベルは1〜5の5段階です。
- [ ] **ラベルの獲得:** AIが生成した問題を解くと、その言語のラベルを獲得できます。
- [ ] **ラベルを持つ人の紹介:** 問題がわからなかったときに、その問題のラベルを持っている人を一覧で表示します。

### 利用の流れ

1. Googleアカウントでログインする
2. AIが生成した問題に取り組む
3. 解けた場合は、その言語のラベルを獲得する
4. わからなかった場合は、その問題のラベルを持っている人の一覧を見る

## 技術構成

- [Next.js](https://nextjs.org/) 16(App Router)
- [React](https://react.dev/) 19
- [TypeScript](https://www.typescriptlang.org/) 5
- [Tailwind CSS](https://tailwindcss.com/) 4

認証、データベース、問題の生成に使うAIは未定です。

## 開発環境のセットアップ

Node.js 20.9以上が必要です。

```bash
git clone https://github.com/shin31500929/generate-assignment.git
cd generate-assignment
npm install
npm run dev
```

ブラウザで <http://localhost:3000> を開くと、画面を確認できます。

## コマンド

| コマンド | 内容 |
| --- | --- |
| `npm run dev` | 開発サーバーを起動する |
| `npm run build` | 本番用にビルドする |
| `npm run start` | ビルドしたアプリを起動する |
| `npm run lint` | ESLintでコードを検査する |
