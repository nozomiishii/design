# @nozomiishii/components

複数プロジェクトで共有する UI コンポーネントを管理するパッケージ。現在は未公開（`private: true`）で、Storybook・Vitest ブラウザ VRT・A11y 自動検査の土台の上で運用している。

## コンポーネント

Storybook のサイドバーは `Foundations`（タイポグラフィ・色・アイコン・シェーダーや基礎コンポーネント）を上、`Components` を下に並べる（[main.ts](./.storybook/main.ts) の `storySorts`）。各ストーリーの `title` には必ず `Foundations/...` または `Components/...` を付ける（グループ名なしの `title` は `Foundations` より上に出てしまう）。

- `src/pull-to-refresh/`: 下へ引っ張って最新化するプルトゥリフレッシュ表示（`PullToRefresh`）。
  - 引っ張り判定の `usePullToRefresh` フック・吹き出しの `SpeechBubble` を含む。
  - 画像は `imageSrc` prop で渡す。同梱しているマスコット画像（手を振るアニメーション WebP）を使いたいときは `src/pull-to-refresh/mascot.ts` の `PULL_TO_REFRESH_MASCOT_IMAGE` を渡す。

## VRT の運用

Storybook・Vitest・A11y・VRT の共通設定は [@nozomiishii/config の Storybook・Vitest ガイド](https://github.com/nozomiishii/config/blob/main/docs/storybook.ja.md) を使う。

- OS 差でスクリーンショットがずれるため、基準画像（`-screenshots/*.png`）の更新は CI（`Components CI` の `storybook-test` ジョブ）に任せる。
- ローカルで動作確認のために生成・更新した `-screenshots/*.png` はコミットせず元に戻す。

## Storybook の配信

Storybook は Cloudflare Workers（`design-storybook`、`https://design-storybook.nozomiishii.workers.dev/`）へ CI/CD から配信する。

- PR プレビューは [components-ci.yaml](../../.github/workflows/components-ci.yaml) の `storybook-preview` ジョブで作成し、PR クローズ時は [components-preview-cleanup.yaml](../../.github/workflows/components-preview-cleanup.yaml) で削除する。
- 本番配信は `main` への push 時、および `main` 上からの手動実行時（`workflow_dispatch`）に [components-cd.yaml](../../.github/workflows/components-cd.yaml) が実行する。
- `workers.dev` の本番 URL と PR プレビュー URL は `nozomiishii/infra` で管理する Cloudflare Access で保護されている。
- デプロイは CI に限定し、API トークンとアカウント ID の 1Password 参照は [.env.deploy](./.env.deploy)、Worker 設定は [cloudflare.config.ts](./.storybook/cloudflare.config.ts) に置く。
