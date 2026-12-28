# design

English | [日本語](./README.ja.md)

🎨 Design system foundation for managing design tokens shared across projects.

## Packages

| Package | Description |
| --- | --- |
| [@nozomiishii/design-tokens](packages/design-tokens/README.md) (Japanese) | Design token package that syncs Figma Variables and Tailwind CSS v4 via [DTCG 2025.10](https://www.designtokens.org/tr/2025.10/format/). |

## Documentation

- [Documentation Index](docs/README.md) (Japanese): Design decisions and operational policies for this repository.

## Figma

[design-tokens](https://www.figma.com/design/fiF1Uytw1lIrwnHYS2ydnd)

## Development

```sh
mise run setup
CI=true pnpm test
pnpm lint
pnpm build
```
