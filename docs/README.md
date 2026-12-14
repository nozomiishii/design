---
tags:
  - index
  - design-tokens
aliases:
  - design docs
---

# ドキュメント一覧

`nozomiishii/design` の設計判断やトークン基盤の運用方針をまとめている。

- [リポジトリの設計方針](リポジトリの設計方針.md): 独立した公開リポジトリにする理由、共有の境界、置かない資産
- [トークンのデータ形式](トークンのデータ形式.md): ツール方言を混ぜず純粋な DTCG 2025.10 JSON を正本にする理由
- [Figma からのトークン同期](Figmaからのトークン同期.md): TokensBrücke を主経路にし、公式エクスポートを予備にする判断と見直し時期
- [トークンの変換エンジン](トークンの変換エンジン.md): Style Dictionary ではなく Terrazzo を選んだ理由と lint の補完
- [トークン生成物の管理](トークン生成物の管理.md): 生成物を `generated/` や `DESIGN.md` へ出力してコミットし、CI の再生成差分でずれを検知する仕組み
