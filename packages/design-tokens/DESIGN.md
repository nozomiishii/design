# デザインシステム

AI と人間の両方が読む。値のセクションは自動生成なので手で編集しない。
ルールのセクションだけ手で育てる。

## ルール

- 色は必ず semantic トークン（`color.*`）を使う。hex や rgb の直値は書かない
- Tailwind ではトークン由来のユーティリティ（`bg-background` `text-text` 等）を使う。arbitrary value（`bg-[#fff]`）は禁止
- ダークモードは `[data-theme="dark"]` で切り替える。`dark:` variant で個別調整せず、トークンの dark 値で解決する
- トークンを増やすときはプライマリ（値そのものの名前）で登録し、用途名のセマンティックラベルは新設しない

## トークン値（自動生成）

<!-- generated:tokens:start -->

| トークン | light | dark |
| --- | --- | --- |
| `color.background` | #FFFFFF | #111111 |
| `color.text` | #111111 | #EEEEEE |
| `fontFamily.mono` | ui-monospace, SF Mono, Menlo, Consolas, monospace | ui-monospace, SF Mono, Menlo, Consolas, monospace |
| `fontFamily.sans` | -apple-system, BlinkMacSystemFont, Hiragino Sans, Hiragino Kaku Gothic ProN, Noto Sans CJK JP, Noto Sans JP, Yu Gothic, sans-serif | -apple-system, BlinkMacSystemFont, Hiragino Sans, Hiragino Kaku Gothic ProN, Noto Sans CJK JP, Noto Sans JP, Yu Gothic, sans-serif |
| `fontSize.2xl` | 24px | 24px |
| `fontSize.3xl` | 30px | 30px |
| `fontSize.4xl` | 36px | 36px |
| `fontSize.5xl` | 48px | 48px |
| `fontSize.base` | 16px | 16px |
| `fontSize.lg` | 18px | 18px |
| `fontSize.sm` | 14px | 14px |
| `fontSize.xl` | 20px | 20px |
| `fontSize.xs` | 12px | 12px |
| `fontWeight.black` | 900 | 900 |
| `fontWeight.bold` | 700 | 700 |
| `fontWeight.regular` | 400 | 400 |
| `lineHeight.2xl` | 32px | 32px |
| `lineHeight.3xl` | 36px | 36px |
| `lineHeight.4xl` | 40px | 40px |
| `lineHeight.5xl` | 52px | 52px |
| `lineHeight.base` | 24px | 24px |
| `lineHeight.body` | 1.8 | 1.8 |
| `lineHeight.lg` | 28px | 28px |
| `lineHeight.sm` | 20px | 20px |
| `lineHeight.xl` | 28px | 28px |
| `lineHeight.xs` | 16px | 16px |

<!-- generated:tokens:end -->

値を変えたいときは Figma Variables を変更し、エクスポートを取り込んで再生成する。
