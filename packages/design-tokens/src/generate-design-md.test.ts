import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { describe, expect, test } from "vitest";
import {
  flattenTokens,
  type FlatTokens,
  loadContexts,
  renderTokensSection,
  replaceGeneratedSection,
  type TokenValue,
} from "./generate-design-md";

const color = (hex: string) => ({
  alpha: 1,
  colorSpace: "srgb",
  components: [0, 0, 0] as [number, number, number],
  hex,
});

describe("renderTokensSection", () => {
  // コンテキストを列、トークンを行にしたテーブルを生成する
  test("renders one row per token with a column per context", () => {
    const contexts = new Map<string, FlatTokens>([
      ["dark", new Map([["color.text", color("#EEEEEE")]])],
      ["light", new Map([["color.text", color("#111111")]])],
    ]);

    expect(renderTokensSection(contexts)).toBe(
      [
        "| トークン | dark | light |",
        "| --- | --- | --- |",
        "| `color.text` | #EEEEEE | #111111 |",
      ].join("\n"),
    );
  });

  test("色以外のトークン値（フォント・寸法・数値）も表形式で出力する", () => {
    const contexts = new Map<string, FlatTokens>([
      [
        "light",
        new Map<string, TokenValue>([
          ["fontFamily.sans", ["Hiragino Sans", "sans-serif"]],
          ["fontSize.sm", { unit: "px", value: 14 }],
          ["fontWeight.regular", 400],
        ]),
      ],
    ]);

    expect(renderTokensSection(contexts)).toBe(
      [
        "| トークン | light |",
        "| --- | --- |",
        "| `fontFamily.sans` | Hiragino Sans, sans-serif |",
        "| `fontSize.sm` | 14px |",
        "| `fontWeight.regular` | 400 |",
      ].join("\n"),
    );
  });

  test("値に含まれるパイプ記号を Markdown テーブル用にエスケープする", () => {
    const contexts = new Map<string, FlatTokens>([
      ["light", new Map<string, TokenValue>([["fontFamily.custom", ["Foo|Bar", "sans-serif"]]])],
    ]);

    expect(renderTokensSection(contexts)).toBe(
      [
        "| トークン | light |",
        "| --- | --- |",
        "| `fontFamily.custom` | Foo\\|Bar, sans-serif |",
      ].join("\n"),
    );
  });
});

describe("replaceGeneratedSection", () => {
  // マーカー間だけを差し替え、前後の手書き部分は保持する
  test("replaces only the content between markers", () => {
    const document = [
      "# rules",
      "<!-- generated:tokens:start -->",
      "old",
      "<!-- generated:tokens:end -->",
      "footer",
    ].join("\n");

    const updated = replaceGeneratedSection(document, "new");

    expect(updated).toContain("# rules");
    expect(updated).toContain("new");
    expect(updated).toContain("footer");
    expect(updated).not.toContain("old");
  });

  // マーカーがない文書はエラーにする
  test("throws when markers are missing", () => {
    expect(() => replaceGeneratedSection("# no markers", "x")).toThrow(/マーカーが必要/);
  });
});

describe("flattenTokens", () => {
  test("$ で始まるメタデータキーを除外して入れ子グループを平坦化する", () => {
    const tokens = flattenTokens({
      $extensions: { "com.figma.modeName": "light" },
      color: {
        surface: {
          card: { $type: "color", $value: color("#FFFFFF") },
        },
        text: { $type: "color", $value: color("#111111") },
      },
    });

    expect(new Set(tokens.keys())).toStrictEqual(new Set(["color.surface.card", "color.text"]));
    expect(tokens.get("color.surface.card")).toStrictEqual(color("#FFFFFF"));
    expect(tokens.get("color.text")).toStrictEqual(color("#111111"));
  });
});

describe("loadContexts", () => {
  test("resolutionOrder に沿って sets と modifiers.theme を合成して読み込む", () => {
    const dir = mkdtempSync(path.join(tmpdir(), "generate-design-md-"));

    try {
      writeFileSync(
        path.join(dir, "typography.tokens.json"),
        JSON.stringify({
          fontSize: {
            sm: { $type: "dimension", $value: { unit: "px", value: 14 } },
          },
        }),
      );
      writeFileSync(
        path.join(dir, "light.tokens.json"),
        JSON.stringify({
          color: {
            text: { $type: "color", $value: color("#111111") },
          },
        }),
      );
      writeFileSync(
        path.join(dir, "dark.tokens.json"),
        JSON.stringify({
          color: {
            text: { $type: "color", $value: color("#EEEEEE") },
          },
        }),
      );
      const resolverPath = path.join(dir, "tokens.resolver.json");
      writeFileSync(
        resolverPath,
        JSON.stringify({
          modifiers: {
            theme: {
              contexts: {
                dark: [{ $ref: "./dark.tokens.json" }],
                light: [{ $ref: "./light.tokens.json" }],
              },
            },
          },
          resolutionOrder: [{ $ref: "#/sets/typography" }, { $ref: "#/modifiers/theme" }],
          sets: {
            typography: {
              sources: [{ $ref: "./typography.tokens.json" }],
            },
          },
        }),
      );

      const contexts = loadContexts(resolverPath);

      expect(contexts.get("light")?.get("fontSize.sm")).toStrictEqual({ unit: "px", value: 14 });
      expect(contexts.get("dark")?.get("fontSize.sm")).toStrictEqual({ unit: "px", value: 14 });
      expect(contexts.get("light")?.get("color.text")).toStrictEqual(color("#111111"));
      expect(contexts.get("dark")?.get("color.text")).toStrictEqual(color("#EEEEEE"));
    } finally {
      rmSync(dir, { force: true, recursive: true });
    }
  });

  test("resolutionOrder を省略しても sets と modifiers.theme を合成して読み込む", () => {
    const dir = mkdtempSync(path.join(tmpdir(), "generate-design-md-no-order-"));

    try {
      writeFileSync(
        path.join(dir, "typography.tokens.json"),
        JSON.stringify({
          fontSize: {
            sm: { $type: "dimension", $value: { unit: "px", value: 14 } },
          },
        }),
      );
      writeFileSync(
        path.join(dir, "light.tokens.json"),
        JSON.stringify({
          color: {
            text: { $type: "color", $value: color("#111111") },
          },
        }),
      );
      const resolverPath = path.join(dir, "tokens.resolver.json");
      writeFileSync(
        resolverPath,
        JSON.stringify({
          modifiers: {
            theme: {
              contexts: {
                light: [{ $ref: "./light.tokens.json" }],
              },
            },
          },
          sets: {
            typography: {
              sources: [{ $ref: "./typography.tokens.json" }],
            },
          },
        }),
      );

      const contexts = loadContexts(resolverPath);

      expect(contexts.get("light")?.get("fontSize.sm")).toStrictEqual({ unit: "px", value: 14 });
      expect(contexts.get("light")?.get("color.text")).toStrictEqual(color("#111111"));
    } finally {
      rmSync(dir, { force: true, recursive: true });
    }
  });

  test("存在しないセット参照や未対応の resolutionOrder 参照は例外を投げる", () => {
    const dir = mkdtempSync(path.join(tmpdir(), "generate-design-md-invalid-"));

    try {
      writeFileSync(
        path.join(dir, "light.tokens.json"),
        JSON.stringify({
          color: {
            text: { $type: "color", $value: color("#111111") },
          },
        }),
      );
      const missingSetPath = path.join(dir, "missing-set.resolver.json");
      writeFileSync(
        missingSetPath,
        JSON.stringify({
          modifiers: {
            theme: {
              contexts: {
                light: [{ $ref: "./light.tokens.json" }],
              },
            },
          },
          resolutionOrder: [{ $ref: "#/sets/missing" }, { $ref: "#/modifiers/theme" }],
          sets: {},
        }),
      );

      expect(() => loadContexts(missingSetPath)).toThrow(
        "resolutionOrder の参照先セットが見つからない: #/sets/missing",
      );

      const unsupportedRefPath = path.join(dir, "unsupported.resolver.json");
      writeFileSync(
        unsupportedRefPath,
        JSON.stringify({
          modifiers: {
            theme: {
              contexts: {
                light: [{ $ref: "./light.tokens.json" }],
              },
            },
          },
          resolutionOrder: [{ $ref: "#/modifiers/density" }, { $ref: "#/modifiers/theme" }],
        }),
      );

      expect(() => loadContexts(unsupportedRefPath)).toThrow(
        "未対応の resolutionOrder 参照: #/modifiers/density",
      );
    } finally {
      rmSync(dir, { force: true, recursive: true });
    }
  });
});
