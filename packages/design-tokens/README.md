# @nozomiishii/design-tokens

Figma Variables と Tailwind CSS v4 を [DTCG 2025.10](https://www.designtokens.org/tr/2025.10/format/) でつなぐデザイントークンパッケージ。

## 仕組み

```txt
Figma Variables（light / dark モード）
  │ TokensBrücke の Push to server（GitHub PR）
  ▼
figma-export.tokens.json（単一ファイル。モードは $extensions.mode に入る）
  │ CI（Design Tokens Sync）が分割・再生成して PR ブランチにコミット
  ▼
tokens/light.tokens.json, tokens/dark.tokens.json（色などテーマ別）
tokens/typography.tokens.json（テーマ非依存。Git で直接管理）
  │ tokens.resolver.json が sets と modifiers.theme で束ねる
  │ pnpm build で生成
  ├─► generated/tokens.css（CSS 変数。:root と [data-theme="dark"]）
  ├─► generated/tailwind-theme.css（Tailwind CSS v4 の @theme）
  └─► DESIGN.md の値セクション（AI・人向け。ルールは手書き）
```

デザイナーの作業は「Figma でプラグインを開いて Push to server を押す」だけ。
分割・トークン検査・再生成は `Design Tokens Sync` が実行して PR ブランチへコミットする。`Design Tokens CI` は PR 上のテスト・lint・生成物の差分検知を担う。

## 使い方

現在は未公開パッケージ（`private: true`）のため、利用時は生成された CSS を参照する。

- `@nozomiishii/design-tokens/tokens.css`: CSS 変数本体（`:root` と `[data-theme="dark"]`）
- `@nozomiishii/design-tokens/tailwind-theme.css`: Tailwind CSS v4 向けの `@theme` 定義
- `@nozomiishii/design-tokens/typography.tokens.json`: テーマ非依存のタイポグラフィトークン JSON（Storybook の `<Typeset />` などで値を再利用する用途）
- トークン値の一覧と利用ルールは [DESIGN.md](DESIGN.md) を参照する。

## TokensBrücke の設定

プラグイン: [TokensBrücke（Figma Community）](https://www.figma.com/community/plugin/1254538877056388290/tokens-bruecke)

General settings:

- Use DTCG keys format: on
- Color mode: `sRGB DTCG`
- Include styles / variable scopes / Figma metadata: すべて off
- Include `.value` string for aliases: off
- Omit collection names: on
  - トークン ID を `color.*` のフラットな形にするため。

Push to server で GitHub PR を選び、次の項目を設定する。

- Personal access token: `repo` スコープの PAT
- Owner: `nozomiishii` / Repository: `design` / Branch: `figma-tokens`
- File name: `packages/design-tokens/figma-export.tokens.json`
- Commit message: `chore(tokens): update tokens from figma`

## コマンド

ビルドと基本の lint には [Terrazzo](https://terrazzo.app/)（`tz` CLI）を使う。以下は `packages/design-tokens/` で実行する。

```bash
pnpm lint                                    # Terrazzo の tz lint + 全モードの検査（コントラスト・過不足）
pnpm build                                   # generated/ と DESIGN.md 値セクションを再生成
pnpm test                                    # 分割・取り込み・検査・生成スクリプトのテスト
pnpm exec tsx src/split-figma-push.ts [入力ファイル]  # 既定は figma-export.tokens.json を手元で分割（CI と同じ処理）
pnpm import:figma <エクスポートフォルダ>      # 公式エクスポート（予備）の取り込み
```

## 運用ルール

- トークンの値変更は普段 Figma から TokensBrücke で行う。AI や人が `tokens/` を直接変更する PR を出す場合は、再生成した `generated/` と `DESIGN.md` も一緒にコミットする。
- `figma-export.tokens.json` は同期用の中間ファイルのため、手で編集せず Figma の TokensBrücke から更新する。
- `generated/` と `DESIGN.md` の値セクションは生成物のため、手で編集せず `pnpm build` で再生成する。
  - 再生成し忘れや手編集による差分は `Design Tokens CI` で検知して失敗させる。設計の詳細は [トークン生成物の管理](../../docs/トークン生成物の管理.md) を参照する。
- Figma のモード名は `light` / `dark` にする。
- [Tokens Studio](https://tokens.studio/) 独自の記法（数式や色の加工に使う `modify` など）は持ち込まない。
  - 理由は [トークンのデータ形式](../../docs/トークンのデータ形式.md) を参照する。

## トークンを増やすとき

- テーマ（light / dark）で値が変わるトークンは Figma Variables に両方の値を追加する。
  - 片方のモードだけに追加すると `pnpm lint` で失敗する。
- タイポグラフィなどテーマ非依存のトークンは `tokens/typography.tokens.json` のように別ファイルへ置き、`tokens.resolver.json` の `sets` と `resolutionOrder` で束ねる。
  - `light.tokens.json` / `dark.tokens.json` に入れると Figma 同期（`split-figma-push.ts`）で上書きされるため混ぜない。
- テキストと背景の組を増やしたら `src/tokens-check.ts` の `CONTRAST_PAIRS` に追加する。
- 新しいトークングループを追加したら、`terrazzo.config.ts` の `tailwind` プラグインの `theme` 設定に足す。
  - テーマ非依存のグループは `css` プラグインの dark permutation の `exclude` にも足す（`[data-theme="dark"]` への重複出力を防ぐため）。

## 公式エクスポート（予備）

Figma でコレクションを右クリックし、Export to JSON を選ぶとモード別の標準形式（DTCG 2025.10）のファイルが取れる。
TokensBrücke が使えないときは `pnpm import:figma` で取り込む。

公式エクスポートを予備にしている理由や公式機能への切り替え条件は [Figma からのトークン同期](../../docs/Figmaからのトークン同期.md) と [追跡 issue #183](https://github.com/nozomiishii/design/issues/183) を参照する。
