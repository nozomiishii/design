/**
全テーマコンテキスト（light / dark）を検査する。

terrazzo lint の a11y/min-contrast はデフォルトコンテキストしか見ないため、
ここで全コンテキストに対して WCAG コントラストとトークンの過不足を検査する。
*/
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

// 検査するテキストと背景のペア。トークンを増やしたらここに追加する。
export const CONTRAST_PAIRS = [
  { background: "color.background", foreground: "color.text" },
] as const;

export const WCAG_AA_MIN_CONTRAST = 4.5;

export interface CheckError {
  context: string;
  message: string;
}

export interface ColorValue {
  alpha?: number;
  colorSpace: string;
  components: [number, number, number];
  hex?: string;
}

export interface DimensionValue {
  unit: string;
  value: number;
}

export type FlatTokens = Map<string, TokenValue>;

export type TokenValue = ColorValue | DimensionValue | number | string | string[];

interface ResolverDocument {
  modifiers: {
    theme: {
      contexts: Record<string, { $ref: string }[]>;
    };
  };
  resolutionOrder?: { $ref: string }[];
  sets?: Record<string, { sources: { $ref: string }[] }>;
}

/**
全コンテキストで CONTRAST_PAIRS のコントラスト比を検査する。
*/
export function checkContrast(
  contexts: Map<string, FlatTokens>,
  pairs: readonly { background: string; foreground: string }[],
  minContrast: number,
): CheckError[] {
  const errors: CheckError[] = [];

  for (const [context, tokens] of contexts) {
    for (const pair of pairs) {
      const foreground = tokens.get(pair.foreground);
      const background = tokens.get(pair.background);

      if (foreground === undefined || background === undefined) {
        continue;
      }

      if (!isColorValue(foreground) || !isColorValue(background)) {
        errors.push({
          context,
          message: `${pair.foreground} と ${pair.background} は色トークンである必要がある`,
        });
        continue;
      }

      const ratio = contrastRatio(foreground.components, background.components);

      if (ratio < minContrast) {
        errors.push({
          context,
          message: `${pair.foreground} と ${pair.background} のコントラスト比 ${ratio.toFixed(2)} が ${String(minContrast)} 未満`,
        });
      }
    }
  }

  return errors;
}

/**
全コンテキストのトークンIDが一致するか検査する。
片方のモードにだけトークンを追加した事故を検出する。
*/
export function checkParity(contexts: Map<string, FlatTokens>): CheckError[] {
  const errors: CheckError[] = [];
  const allIds = new Set<string>();

  for (const tokens of contexts.values()) {
    for (const id of tokens.keys()) {
      allIds.add(id);
    }
  }

  for (const [context, tokens] of contexts) {
    for (const id of allIds) {
      if (!tokens.has(id)) {
        errors.push({
          context,
          message: `トークン ${id} がコンテキスト ${context} に存在しない`,
        });
      }
    }
  }

  return errors;
}

/**
WCAG 2.1 のコントラスト比。1(同色) 〜 21(白黒)。
*/
export function contrastRatio(a: [number, number, number], b: [number, number, number]): number {
  const la = relativeLuminance(a);
  const lb = relativeLuminance(b);
  const [lighter, darker] = la >= lb ? [la, lb] : [lb, la];

  return (lighter + 0.05) / (darker + 0.05);
}

/**
DTCG トークングループを `color.text` 形式のIDに平坦化する。
*/
export function flattenTokens(group: Record<string, unknown>, prefix = ""): FlatTokens {
  const result: FlatTokens = new Map();

  for (const [key, value] of Object.entries(group)) {
    if (key.startsWith("$")) {
      continue;
    }

    if (typeof value !== "object" || value === null) {
      continue;
    }

    const id = prefix === "" ? key : `${prefix}.${key}`;
    const node = value as Record<string, unknown>;

    if ("$value" in node) {
      result.set(id, node.$value as TokenValue);
    } else {
      for (const [childId, childValue] of flattenTokens(node, id)) {
        result.set(childId, childValue);
      }
    }
  }

  return result;
}

/**
色トークンかどうか判定する。
*/
export function isColorValue(value: unknown): value is ColorValue {
  return (
    typeof value === "object" &&
    value !== null &&
    !Array.isArray(value) &&
    "colorSpace" in value &&
    "components" in value
  );
}

/**
寸法トークンかどうか判定する。
*/
export function isDimensionValue(value: unknown): value is DimensionValue {
  return (
    typeof value === "object" &&
    value !== null &&
    !Array.isArray(value) &&
    "value" in value &&
    "unit" in value
  );
}

/**
リゾルバ文書からコンテキストごとの平坦化済みトークンを読み込む。
*/
export function loadContexts(resolverPath: string): Map<string, FlatTokens> {
  const resolver = JSON.parse(readFileSync(resolverPath, "utf-8")) as ResolverDocument;
  const baseDir = path.dirname(resolverPath);

  const mergeSources = (target: FlatTokens, sources: readonly { $ref: string }[] = []): void => {
    for (const source of sources) {
      const tokens = JSON.parse(
        readFileSync(path.resolve(baseDir, source.$ref), "utf-8"),
      ) as Record<string, unknown>;

      for (const [id, value] of flattenTokens(tokens)) {
        target.set(id, value);
      }
    }
  };

  const contexts = new Map<string, FlatTokens>();
  const themeContexts = Object.entries(resolver.modifiers.theme.contexts);
  const tokenSets = Object.values(resolver.sets ?? {});

  for (const [context, sources] of themeContexts) {
    const merged: FlatTokens = new Map();

    if (resolver.resolutionOrder === undefined) {
      for (const tokenSet of tokenSets) {
        mergeSources(merged, tokenSet.sources);
      }
      mergeSources(merged, sources);
      contexts.set(context, merged);
      continue;
    }

    for (const entry of resolver.resolutionOrder) {
      if (entry.$ref.startsWith("#/sets/")) {
        const tokenSetName = entry.$ref.slice("#/sets/".length);

        if (resolver.sets === undefined || !Object.hasOwn(resolver.sets, tokenSetName)) {
          throw new Error(`resolutionOrder の参照先セットが見つからない: ${entry.$ref}`);
        }

        mergeSources(merged, resolver.sets[tokenSetName]?.sources);
      } else if (entry.$ref === "#/modifiers/theme") {
        mergeSources(merged, sources);
      } else {
        throw new Error(`未対応の resolutionOrder 参照: ${entry.$ref}`);
      }
    }

    contexts.set(context, merged);
  }

  return contexts;
}

/**
WCAG 2.1 の相対輝度。components は 0-1 の sRGB。
*/
export function relativeLuminance(components: [number, number, number]): number {
  const [r, g, b] = components.map((c) =>
    c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4,
  ) as [number, number, number];

  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

const isMain =
  process.argv[1] !== undefined && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);

/**
CLI から直接実行されたときに全コンテキストのトークンを検査する。
*/
function runEntrypoint(): void {
  if (!isMain) {
    return;
  }

  const resolverPath = path.resolve(
    path.dirname(fileURLToPath(import.meta.url)),
    "../tokens.resolver.json",
  );
  const contexts = loadContexts(resolverPath);
  const errors = [
    ...checkParity(contexts),
    ...checkContrast(contexts, CONTRAST_PAIRS, WCAG_AA_MIN_CONTRAST),
  ];

  if (errors.length > 0) {
    for (const error of errors) {
      console.error(`✗ [${error.context}] ${error.message}`);
    }
    process.exitCode = 1;
  } else {
    console.warn(`✔ 全コンテキスト検査OK (${contexts.keys().toArray().join(", ")})`);
  }
}

runEntrypoint();
