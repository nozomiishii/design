# design

[English](./README.md) | 日本語

🎨 デザインシステムの土台。複数プロジェクトで共有するデザイントークンと UI コンポーネントを管理するリポジトリ。

## Packages

| Package | Description |
| --- | --- |
| [@nozomiishii/design-tokens](packages/design-tokens/README.md) | Figma Variables と Tailwind CSS v4 を [DTCG 2025.10](https://www.designtokens.org/tr/2025.10/format/) で同期するトークンパッケージ。 |
| [@nozomiishii/components](packages/components/README.md) | Storybook・Vitest ブラウザ VRT・A11y 検査を備えた共通 UI コンポーネントパッケージ。 |

## Documentation

- [ドキュメント一覧](docs/README.md): このリポジトリの設計判断や運用方針。

## Figma

[design-tokens](https://www.figma.com/design/fiF1Uytw1lIrwnHYS2ydnd)

## Development

```sh
mise run setup
CI=true pnpm test
pnpm lint
pnpm build
```
