# Repository Guidelines

複数プロジェクトで共有するデザインシステムの土台を管理する公開リポジトリ。

## セットアップ

```sh
mise run setup
```

## ドキュメントの入口

- 設計判断や運用方針の一覧: [docs/README.md](docs/README.md)
- トークン基盤の使い方・同期設定・運用ルール: [packages/design-tokens/README.md](packages/design-tokens/README.md)
- トークンの利用ルールと参照先: [packages/design-tokens/DESIGN.md](packages/design-tokens/DESIGN.md)
- 共通コンポーネントパッケージと Storybook・VRT の運用: [packages/components/README.md](packages/components/README.md)

## 公開リポジトリに置かないもの

このリポジトリは公開のため、再配布できない資産や未公開プロダクトの情報は置かない。具体的な対象は [リポジトリの設計方針](docs/リポジトリの設計方針.md#公開リポジトリに置かないもの) を参照する。
