# デザインシステム

AI と人間の両方が読む。利用ルールだけを手で育て、トークンの値は Terrazzo の生成ファイルを参照する。

## ルール

- 色は必ず semantic トークン（`color.*`）を使う。hex や rgb の直値は書かない
- Tailwind ではトークン由来のユーティリティ（`bg-background` `text-text` 等）を使う。arbitrary value（`bg-[#fff]`）は禁止
- タイプスケールは `text-sm/sm`・`text-5xl/5xl` のようにサイズと行間を組で使う（単体の `text-5xl` は Tailwind 既定の行間が使われるため）
- ダークモードは `[data-theme="dark"]` で切り替える。`dark:` variant で個別調整せず、トークンの dark 値で解決する

## トークン値の参照先

- [generated/tokens.css](generated/tokens.css): CSS 変数本体（`:root` と `[data-theme="dark"]`）
- [generated/tailwind-theme.css](generated/tailwind-theme.css): Tailwind CSS v4 の `@theme` 定義

## 値を変更するとき

- 色などテーマ別トークンを変えたいときは Figma Variables を変更し、TokensBrücke から PR を作る。モード分割と再生成は CI（`Design Tokens Sync`）が自動で行う。
- タイポグラフィなどテーマ非依存トークンを変えたいときは `tokens/typography.tokens.json` を直接編集し、`pnpm build` で生成物を更新する。

手順の詳細は [README.md](README.md) を参照する。
