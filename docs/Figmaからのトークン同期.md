---
tags:
  - design-tokens
  - figma
aliases:
  - TokensBrücke
  - Figma エクスポート
  - import:figma
---

# Figma からのトークン同期

Figma Variables から Git への取り込みは、GitHub PR 作成まで自動化できる TokensBrücke を主経路とし、Figma 公式エクスポートと `pnpm import:figma` を予備として残す（設定手順は [packages/design-tokens/README.md](../packages/design-tokens/README.md) を参照）。

## なぜ TokensBrücke を選んでいるか

毎回の手動エクスポートを避けつつ、DTCG 2025.10 表記でそのまま GitHub PR を作れるため（プラグイン 10 種の比較は [dev#2995](https://github.com/nozomiishii/dev/pull/2995)）。

- デザイナー側の作業は Figma で Push to server を押すだけで済む。

## 見送った案

| 案 | 見送った理由 |
| --- | --- |
| Figma 公式のエクスポート | 手動ダウンロードのみで、Git / PR 連携や composite tokens（typography / shadow / gradient）への対応が無いため |
| Figma Variables REST API | Enterprise プラン限定で、Education プランでは使えないため |
| 他の Figma プラグイン | GitHub PR 作成と DTCG 2025.10 表記の両方を満たすものが無かったため |

## 注意点

- TokensBrücke が push するのはモードを `$extensions.mode` に入れた単一ファイルのため、`design-tokens-sync` の CI でモード別ファイルへの分割と再生成を行い、PR ブランチへコミットする。

## 見直しのタイミング

- TokensBrücke v3.7.0 以降のモード分割出力が `tokens/` の出力と一致することを確認できたら、`split-figma-push.ts` と `figma-export.tokens.json` を外す（[追跡 issue #183](https://github.com/nozomiishii/design/issues/183)）。
- Figma 公式で Git / PR 連携と composite tokens 対応が揃ったら、TokensBrücke から公式機能へ差し替える。
