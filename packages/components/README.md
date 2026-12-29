# @nozomiishii/components

複数プロジェクトで共有する UI コンポーネントを育てるパッケージ。現在は未公開（`private: true`）で、Storybook・Vitest ブラウザ VRT・A11y 自動検査の土台と Typography の確認ページから始めている。

## コマンド

以下は `packages/components/` で実行する。

```bash
pnpm storybook:dev                  # Storybook を起動（http://localhost:6006）
pnpm storybook:build                # Storybook を静的ビルド
pnpm test --project storybook       # 全 story の A11y 検査と VRT 比較
pnpm lint                           # ESLint を実行
pnpm typecheck                      # TypeScript の型検査を実行
```

## VRT の運用

Storybook・Vitest・A11y・VRT の共通設定は [@nozomiishii/config の Storybook・Vitest ガイド](https://github.com/nozomiishii/config/blob/main/docs/storybook.ja.md) を使う。

- OS 差でスクリーンショットがずれるため、基準画像（`-screenshots/*.png`）の更新は CI（`Components CI` の `storybook-test` ジョブ）に任せる。
- ローカルで動作確認のために生成した `-screenshots/` はコミットせず削除する。
