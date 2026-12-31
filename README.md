# 新春の寿ぎ｜3D年賀状

年賀状をモチーフにした、HTML・CSS・JavaScriptだけで動く静的ウェブサイトです。カードの表裏を3D回転で見せます。

## サイトのファイル

- `client/index.html` — ページの構造とSVGアイコン
- `client/style.css` — 色、レイアウト、レスポンシブ表示、3Dカードの見た目
- `client/script.js` — カードの回転・ドラッグ・共有操作

## プレビューとビルド

Viteはプレビューと静的ビルドのためだけに使います。ローカルでは `pnpm install` のあと `pnpm dev:static`、ビルドは `pnpm build:static` を実行します。

`vite.config.js` と `package.json` はこのプレビュー・ビルド設定です。`client/public/manus-routes.json` と `app.config.ts` はWebdevのプレビューとプロジェクトアイコンに必要な設定です。
