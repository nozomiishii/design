import { type RefObject, useEffect, useRef, useState } from "react";
import type { ElementComment } from "./adapter";
import { fingerprintOf, isCommentUiElement, resolveCommentAnchors } from "./dom-anchor";

const REWIRE_DEBOUNCE_MS = 350;
const BADGE_LABEL_MAX_LENGTH = 24;
const OBSERVED_ATTRIBUTES = ["class", "hidden", "id", "style"];

export interface CommentAnchorBadge {
  count: number;
  element: HTMLElement;
  key: string;
  label: string;
  latestCommentId: number;
}

export interface UseCommentAnchorsOptions {
  mainRef: RefObject<HTMLElement | null>;
  rawComments: readonly ElementComment[];
}

export interface UseCommentAnchorsResult {
  anchorsByCommentId: ReadonlyMap<number, HTMLElement>;
  badges: readonly CommentAnchorBadge[];
}

const EMPTY_RESULT: UseCommentAnchorsResult = {
  anchorsByCommentId: new Map(),
  badges: [],
};

export function useCommentAnchors({
  mainRef,
  rawComments,
}: UseCommentAnchorsOptions): UseCommentAnchorsResult {
  const [domRevision, setDomRevision] = useState(0);
  const [result, setResult] = useState<UseCommentAnchorsResult>(EMPTY_RESULT);
  const elementKeysRef = useRef(new WeakMap<HTMLElement, string>());
  const nextKeyIdRef = useRef(0);

  // ホスト DOM の変化（要素追加・文字変更・表示切替）を検知して再解決の契機を増やす
  useEffect(() => {
    const main = mainRef.current;

    if (!main) {
      return;
    }

    let rewireTimer: null | ReturnType<typeof setTimeout> = null;

    const observer = new MutationObserver((records) => {
      if (records.every((record) => isIgnorableMutation(record))) {
        return;
      }

      if (rewireTimer) {
        clearTimeout(rewireTimer);
      }

      rewireTimer = setTimeout(() => {
        rewireTimer = null;
        setDomRevision((previous) => previous + 1);
      }, REWIRE_DEBOUNCE_MS);
    });

    observer.observe(main, {
      attributeFilter: OBSERVED_ATTRIBUTES,
      attributes: true,
      characterData: true,
      childList: true,
      subtree: true,
    });

    return () => {
      if (rewireTimer) {
        clearTimeout(rewireTimer);
      }

      observer.disconnect();
    };
  }, [mainRef]);

  // コメント一覧・DOM 変化ごとに CSS セレクタとテキスト補助で対象要素を解決する
  useEffect(() => {
    const main = mainRef.current;
    let isDisposed = false;

    queueMicrotask(() => {
      if (isDisposed) {
        return;
      }

      if (!main) {
        setResult(EMPTY_RESULT);

        return;
      }

      const anchorsByCommentId = resolveCommentAnchors(main, rawComments);
      const groups = new Map<HTMLElement, { count: number; latestCommentId: number }>();

      for (const comment of rawComments) {
        if (comment.resolved) {
          continue;
        }

        const element = anchorsByCommentId.get(comment.id);

        if (!element) {
          continue;
        }

        const existing = groups.get(element);

        if (existing) {
          existing.count += 1;
          existing.latestCommentId = Math.max(existing.latestCommentId, comment.id);
        } else {
          groups.set(element, { count: 1, latestCommentId: comment.id });
        }
      }

      const badges: CommentAnchorBadge[] = [];

      for (const [element, group] of groups) {
        let key = elementKeysRef.current.get(element);

        if (!key) {
          nextKeyIdRef.current += 1;
          key = `anchor-${String(nextKeyIdRef.current)}`;
          elementKeysRef.current.set(element, key);
        }

        badges.push({
          count: group.count,
          element,
          key,
          label: labelForElement(element),
          latestCommentId: group.latestCommentId,
        });
      }

      setResult({ anchorsByCommentId, badges });
    });

    return () => {
      isDisposed = true;
    };
  }, [domRevision, mainRef, rawComments]);

  return result;
}

function isIgnorableMutation(record: MutationRecord): boolean {
  if (record.target instanceof Element && isCommentUiElement(record.target)) {
    return true;
  }

  if (record.type === "attributes") {
    return false;
  }

  if (record.type === "characterData") {
    return Boolean(record.target.parentElement && isCommentUiElement(record.target.parentElement));
  }

  const nodes = [...record.addedNodes, ...record.removedNodes];

  if (nodes.length === 0) {
    return true;
  }

  return nodes.every((node) => node instanceof Element && isCommentUiElement(node));
}

function labelForElement(element: HTMLElement): string {
  const ariaLabel = element.getAttribute("aria-label")?.trim() ?? "";
  const trimmed = ariaLabel.length > 0 ? ariaLabel : fingerprintOf(element).trim();

  if (trimmed.length <= BADGE_LABEL_MAX_LENGTH) {
    return trimmed;
  }

  return `${trimmed.slice(0, BADGE_LABEL_MAX_LENGTH)}…`;
}
