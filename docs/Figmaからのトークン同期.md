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

Figma Variables から Git への普段の取り込みには [TokensBrücke](https://www.figma.com/community/plugin/1254538877056388290/tokens-bruecke) を使い、Figma 公式のエクスポートと `pnpm import:figma` は TokensBrücke が使えないときの予備として残している。設定や同期の手順は [packages/design-tokens/README.md](../packages/design-tokens/README.md) を参照する。

## なぜ TokensBrücke を選んでいるか

毎回手動で書き出して配置する手間を省きつつ、[DTCG 2025.10](https://www.designtokens.org/tr/2025.10/format/) をベースにそのまま GitHub へ PR を作れるため。他プラグインとの比較は [dev#2995](https://github.com/nozomiishii/dev/pull/2995) を参照する。

- デザイナー側の作業は Figma で Push to server を押すだけで済む。

## 見送った案

| 案 | 見送った理由 |
| --- | --- |
| Figma 公式のエクスポート | 手動ダウンロードのみで、Git / PR 連携や複合トークン（typography・shadow・gradient）への対応が無いため |
| Figma Variables REST API | Enterprise プラン限定で、Education プランでは使えないため |
| 他の Figma プラグイン | GitHub PR 作成と DTCG 2025.10 形式の両方を満たすものが無かったため |

## 注意点

- TokensBrücke から送られるのは単一ファイルに全モードがまとまった形式（`$extensions.mode`）のため、CI（`Design Tokens Sync`）でモード別に分割し、生成物を作り直して PR ブランチへコミットしている。

## 見直しのタイミング

- TokensBrücke v3.7.0 以降のモード分割出力が現在の `packages/design-tokens/tokens/` の形式と一致することを確認できたら、`packages/design-tokens/src/split-figma-push.ts` と `packages/design-tokens/figma-export.tokens.json` を外す。経過は [追跡 issue #183](https://github.com/nozomiishii/design/issues/183) で管理している。
- Figma 公式で Git / PR 連携と複合トークン対応が揃ったら、TokensBrücke から公式機能へ差し替える。
