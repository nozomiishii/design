import purify from "dompurify";
import parse, {
  attributesToProps,
  type DOMNode,
  domToReact,
  Element,
  type HTMLReactParserOptions,
} from "html-react-parser";
import { createElement, useMemo } from "react";

// ボタンやリンクをそのまま描画すると親の role="button" と入れ子になるため、非インタラクティブ要素へ落とす。
const NON_INTERACTIVE_TAG: Record<string, string> = {
  a: "span",
  button: "span",
  details: "div",
  fieldset: "div",
  form: "div",
  label: "span",
  summary: "span",
};

const PARSER_OPTIONS: HTMLReactParserOptions = {
  replace(domNode) {
    if (!(domNode instanceof Element)) {
      return;
    }

    const replacement = NON_INTERACTIVE_TAG[domNode.name.toLowerCase()];

    if (!replacement) {
      return;
    }

    const props = attributesToProps(domNode.attribs, replacement);

    if (domNode.children.length === 0) {
      return createElement(replacement, props);
    }

    return createElement(
      replacement,
      props,
      domToReact(domNode.children as DOMNode[], PARSER_OPTIONS),
    );
  },
};

/**
保存済み HTML レプリカを DOMPurify で無害化し、非インタラクティブな React 要素として描画する。
*/
export function ReplicaPreview({ html }: { html: string }) {
  const nodes = useMemo(() => {
    if (!html || typeof window === "undefined") {
      return null;
    }

    return parse(purify.sanitize(html, { FORBID_ATTR: ["id", "tabindex"] }), PARSER_OPTIONS);
  }, [html]);

  return (
    <div
      className="pointer-events-none relative box-border max-w-full overflow-hidden rounded-[16px_16px_6px_16px] border border-[#e9e7e2] bg-[#f5f5f3] bg-[radial-gradient(circle,#d8d5ce_1.1px,transparent_1.3px)] bg-size-[18px_18px] p-3 wrap-anywhere text-[#1a1718] contain-layout contain-paint select-none [-webkit-touch-callout:none] *:my-0! *:box-border *:max-w-full *:border-2 *:border-[#0d99ff] *:bg-transparent *:px-3 *:py-2.5"
      data-comment-replica=""
    >
      {nodes}
    </div>
  );
}
