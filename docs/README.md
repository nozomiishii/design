---
tags:
  - index
  - design-tokens
aliases:
  - design docs
---

# ドキュメント一覧

`nozomiishii/design` の設計判断やトークン基盤の運用方針をまとめている。日常の使い方や同期設定は [packages/design-tokens/README.md](../packages/design-tokens/README.md) を参照する。

- [リポジトリの設計方針](リポジトリの設計方針.md): 独立した公開リポジトリにする理由、全プロジェクトで共有する範囲、置かない資産
- [トークンのデータ形式](トークンのデータ形式.md): ツール独自の記法を混ぜず、標準形式（DTCG）の JSON で管理する理由
- [Figma からのトークン同期](Figmaからのトークン同期.md): TokensBrücke で Figma から取り込む理由と、見直し条件
- [トークンの変換エンジン](トークンの変換エンジン.md): 変換ツールに Terrazzo を選んだ理由と役割の絞り込み
- [トークン生成物の管理](トークン生成物の管理.md): 生成物を `generated/` や `DESIGN.md` へ出力してコミットし、CI で再生成して差分を検知する仕組み
