/**
DESIGN.md の値セクションをトークンから再生成する。

値はトークンが真実の源。DESIGN.md のマーカー間だけを書き換え、
手書きのルールセクションには触れない。
*/
import { readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const START_MARKER = "<!-- generated:tokens:start -->";
const END_MARKER = "<!-- generated:tokens:end -->";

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
リゾルバ文書からコンテキストごとの平坦化済みトークンを読み込む。
*/
export function loadContexts(resolverPath: string): Map<string, FlatTokens> {
  const resolver = JSON.parse(readFileSync(resolverPath, "utf-8")) as ResolverDocument;
  const baseDir = path.dirname(resolverPath);
  const contexts = new Map<string, FlatTokens>();
  const themeContexts = Object.entries(resolver.modifiers.theme.contexts);
  const tokenSets = Object.values(resolver.sets ?? {});

  for (const [context, sources] of themeContexts) {
    const merged: FlatTokens = new Map();

    if (resolver.resolutionOrder === undefined) {
      for (const tokenSet of tokenSets) {
        mergeSources(merged, baseDir, tokenSet.sources);
      }
      mergeSources(merged, baseDir, sources);
      contexts.set(context, merged);
      continue;
    }

    for (const entry of resolver.resolutionOrder) {
      if (entry.$ref.startsWith("#/sets/")) {
        const tokenSetName = entry.$ref.slice("#/sets/".length);

        if (resolver.sets === undefined || !Object.hasOwn(resolver.sets, tokenSetName)) {
          throw new Error(`resolutionOrder の参照先セットが見つからない: ${entry.$ref}`);
        }

        mergeSources(merged, baseDir, resolver.sets[tokenSetName]?.sources);
      } else if (entry.$ref === "#/modifiers/theme") {
        mergeSources(merged, baseDir, sources);
      } else {
        throw new Error(`未対応の resolutionOrder 参照: ${entry.$ref}`);
      }
    }

    contexts.set(context, merged);
  }

  return contexts;
}

/**
コンテキスト別のトークン値を Markdown テーブルにする。
*/
export function renderTokensSection(contexts: ReturnType<typeof loadContexts>): string {
  const contextNames = contexts.keys().toArray();
  const allIds = new Set<string>();

  for (const tokens of contexts.values()) {
    for (const id of tokens.keys()) {
      allIds.add(id);
    }
  }

  const lines = [
    `| トークン | ${contextNames.join(" | ")} |`,
    `| --- | ${contextNames.map(() => "---").join(" | ")} |`,
  ];

  const sortedIds = allIds
    .values()
    .toArray()
    .toSorted((a, b) => a.localeCompare(b));

  for (const id of sortedIds) {
    const values = contextNames.map((context) => {
      return formatTokenValue(contexts.get(context)?.get(id));
    });
    lines.push(`| \`${id}\` | ${values.join(" | ")} |`);
  }

  return lines.join("\n");
}

/**
マーカー間を差し替えた本文を返す。
*/
export function replaceGeneratedSection(document: string, section: string): string {
  const start = document.indexOf(START_MARKER);
  const end = document.indexOf(END_MARKER);

  if (start === -1 || end === -1 || end < start) {
    throw new Error(`DESIGN.md に ${START_MARKER} と ${END_MARKER} のマーカーが必要`);
  }

  return `${document.slice(0, start + START_MARKER.length)}\n\n${section}\n\n${document.slice(end)}`;
}

function formatTokenValue(value: TokenValue | undefined): string {
  if (value === undefined) {
    return "-";
  }

  let formatted: string;

  if (isColorValue(value)) {
    formatted = value.hex ?? "-";
  } else if (isDimensionValue(value)) {
    formatted = `${String(value.value)}${value.unit}`;
  } else if (Array.isArray(value)) {
    formatted = value.join(", ");
  } else {
    formatted = String(value);
  }

  return formatted.replaceAll("|", String.raw`\|`);
}

function isColorValue(value: unknown): value is ColorValue {
  return (
    typeof value === "object" &&
    value !== null &&
    !Array.isArray(value) &&
    "colorSpace" in value &&
    "components" in value
  );
}

function isDimensionValue(value: unknown): value is DimensionValue {
  return (
    typeof value === "object" &&
    value !== null &&
    !Array.isArray(value) &&
    "value" in value &&
    "unit" in value
  );
}

function mergeSources(
  target: FlatTokens,
  baseDir: string,
  sources: readonly { $ref: string }[] = [],
): void {
  for (const source of sources) {
    const tokens = JSON.parse(readFileSync(path.resolve(baseDir, source.$ref), "utf-8")) as Record<
      string,
      unknown
    >;

    for (const [id, value] of flattenTokens(tokens)) {
      target.set(id, value);
    }
  }
}

const isMain =
  process.argv[1] !== undefined && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);

if (isMain) {
  const packageDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
  const designMdPath = path.resolve(packageDir, "DESIGN.md");
  const contexts = loadContexts(path.resolve(packageDir, "tokens.resolver.json"));

  const document = readFileSync(designMdPath, "utf-8");
  const updated = replaceGeneratedSection(document, renderTokensSection(contexts));
  writeFileSync(designMdPath, updated);
  console.warn("✔ DESIGN.md の値セクションを再生成");
}
