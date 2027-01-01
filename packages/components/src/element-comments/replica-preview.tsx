import purify from "dompurify";
import parse, {
  attributesToProps,
  type DOMNode,
  domToReact,
  Element,
  type HTMLReactParserOptions,
} from "html-react-parser";
import { createElement, useMemo } from "react";

// プレビュー内で操作や外部読み込みを起こす要素・属性は DOMPurify で除去する。
const SANITIZE_CONFIG = {
  FORBID_ATTR: [
    "autofocus",
    "contenteditable",
    "draggable",
    "formaction",
    "href",
    "id",
    "name",
    "srcset",
    "tabindex",
    "xlink:href",
  ],
  FORBID_TAGS: [
    "area",
    "audio",
    "canvas",
    "dialog",
    "embed",
    "foreignobject",
    "iframe",
    "input",
    "link",
    "meta",
    "object",
    "optgroup",
    "option",
    "script",
    "select",
    "source",
    "style",
    "textarea",
    "track",
    "use",
    "video",
  ],
  USE_PROFILES: { html: true, svg: true },
};

// ボタン・リンク等もフォーカス不能な非インタラクティブ要素へ落として見た目を保つ。
const DOWNGRADED_TAGS: Record<string, string> = {
  a: "span",
  button: "span",
  details: "div",
  fieldset: "div",
  form: "div",
  label: "span",
  summary: "span",
};

const VOID_TAGS = new Set(["br", "col", "hr", "img", "wbr"]);

// プレビュー枠の外へ飛び出す配置指定や外部参照をインライン style から除く。
const BLOCKED_STYLE_PROPERTIES = new Set([
  "animation",
  "bottom",
  "inset",
  "inset-block",
  "inset-block-end",
  "inset-block-start",
  "inset-inline",
  "inset-inline-end",
  "inset-inline-start",
  "left",
  "pointer-events",
  "position",
  "right",
  "top",
  "transition",
  "z-index",
]);

const PARSER_OPTIONS: HTMLReactParserOptions = {
  replace(domNode) {
    if (!(domNode instanceof Element)) {
      return;
    }

    const rawTag = domNode.name.toLowerCase();
    const nextTag = DOWNGRADED_TAGS[rawTag] ?? domNode.name;
    const nextAttribs = { ...domNode.attribs };
    let didChange = nextTag !== domNode.name;

    if (
      rawTag === "img" &&
      typeof nextAttribs.src === "string" &&
      !isSafeImageSrc(nextAttribs.src)
    ) {
      delete nextAttribs.src;
      didChange = true;
    }

    if (typeof nextAttribs.style === "string") {
      const safeStyle = sanitizeInlineStyle(nextAttribs.style);

      if (safeStyle !== nextAttribs.style) {
        didChange = true;
      }

      if (safeStyle) {
        nextAttribs.style = safeStyle;
      } else {
        delete nextAttribs.style;
      }
    }

    if (!didChange) {
      return;
    }

    const props = attributesToProps(nextAttribs, nextTag);

    if (VOID_TAGS.has(rawTag) || domNode.children.length === 0) {
      return createElement(nextTag, props);
    }

    return createElement(nextTag, props, domToReact(domNode.children as DOMNode[], PARSER_OPTIONS));
  },
};

/**
保存済み HTML レプリカを DOMPurify で無害化し、非インタラクティブな React 要素ツリーとして描画する。
*/
export function ReplicaPreview({ html }: { html: string }) {
  const nodes = useMemo(() => {
    if (!html || typeof window === "undefined") {
      return null;
    }

    const cleanHtml = purify.sanitize(html, SANITIZE_CONFIG);

    return parse(cleanHtml, PARSER_OPTIONS);
  }, [html]);

  return (
    <div
      className="pointer-events-none relative box-border max-w-full overflow-hidden rounded-[16px_16px_6px_16px] border border-[#e9e7e2] ec-replica-box p-3 wrap-anywhere"
      data-comment-replica=""
    >
      {nodes}
    </div>
  );
}

function isSafeImageSrc(value: string): boolean {
  const normalized = value.replaceAll(/[\p{Cc}\s]+/gu, "").toLowerCase();

  return (
    normalized.startsWith("https://") ||
    normalized.startsWith("http://") ||
    normalized.startsWith("/") ||
    normalized.startsWith("./") ||
    normalized.startsWith("../") ||
    normalized.startsWith("data:image/png;") ||
    normalized.startsWith("data:image/jpeg;") ||
    normalized.startsWith("data:image/gif;") ||
    normalized.startsWith("data:image/webp;")
  );
}

function sanitizeInlineStyle(styleText: string): string {
  // CSS コメントを悪用したプロパティ名・関数名チェック回避を防ぐため先に除去する。
  const withoutComments = styleText.replaceAll(/\/\*[\s\S]*?\*\//g, "");

  if (withoutComments.includes("/*")) {
    return "";
  }

  const safeDeclarations: string[] = [];

  for (const declaration of withoutComments.split(";")) {
    const separatorIndex = declaration.indexOf(":");

    if (separatorIndex === -1) {
      continue;
    }

    const name = declaration.slice(0, separatorIndex).trim().toLowerCase();
    const value = declaration.slice(separatorIndex + 1).trim();

    if (
      !name ||
      !value ||
      BLOCKED_STYLE_PROPERTIES.has(name) ||
      name.startsWith("animation-") ||
      name.startsWith("transition-")
    ) {
      continue;
    }

    if (/\\|(?:url|image-set|cross-fade|src|expression)\s*\(|@import/i.test(value)) {
      continue;
    }

    safeDeclarations.push(`${name}: ${value}`);
  }

  return safeDeclarations.join("; ");
}
