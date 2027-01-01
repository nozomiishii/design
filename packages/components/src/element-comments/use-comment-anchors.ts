import { type RefObject, useEffect, useMemo, useRef, useState } from "react";
import type { ElementComment } from "./adapter";
import { isCommentUiElement, reanchorComments } from "./dom-anchor";

const REWIRE_DEBOUNCE_MS = 350;
const SVG_NS = "http://www.w3.org/2000/svg";
const BUBBLE_PATH_D =
  "M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z";
const NON_CONTAINER_TAGS = new Set([
  "AUDIO",
  "BR",
  "CANVAS",
  "HR",
  "IFRAME",
  "IMG",
  "INPUT",
  "SELECT",
  "TEXTAREA",
  "VIDEO",
]);

export interface UseCommentAnchorsOptions {
  isModeActive: boolean;
  mainRef: RefObject<HTMLElement | null>;
  onBadgeSelect: (commentId: number) => void;
  rawComments: ElementComment[];
  suppressClickUntilRef?: RefObject<number>;
  targetSelector: string;
}

export function useCommentAnchors({
  isModeActive,
  mainRef,
  onBadgeSelect,
  rawComments,
  suppressClickUntilRef,
  targetSelector,
}: UseCommentAnchorsOptions): {
  anchorsByCid: ReadonlyMap<string, HTMLElement>;
  comments: ElementComment[];
} {
  const [anchorsByCid, setAnchorsByCid] = useState<ReadonlyMap<string, HTMLElement>>(
    () => new Map(),
  );
  const [isAnchorsReady, setIsAnchorsReady] = useState(false);

  const cidNextRef = useRef(0);
  const commentsRef = useRef<ElementComment[]>([]);
  const onBadgeSelectRef = useRef(onBadgeSelect);

  useEffect(() => {
    onBadgeSelectRef.current = onBadgeSelect;
  }, [onBadgeSelect]);

  // DOM 採番・MutationObserver 再配線・main 単位のクリック抑止とバッジ押下ハンドリング
  useEffect(() => {
    const main = mainRef.current;

    if (!main) {
      return;
    }

    let isDisposed = false;
    let rewireTimer: null | ReturnType<typeof setTimeout> = null;
    const trimmedSelector = targetSelector.trim();

    const collectAnchors = (): Map<string, HTMLElement> => {
      if (trimmedSelector) {
        for (const element of main.querySelectorAll(trimmedSelector)) {
          if (!(element instanceof HTMLElement) || isCommentUiElement(element)) {
            continue;
          }

          if ((element.dataset.cid ?? "") === "") {
            element.dataset.cid = `t${String(cidNextRef.current++)}`;
          }
        }
      }

      const nextAnchors = new Map<string, HTMLElement>();

      for (const element of main.querySelectorAll("*")) {
        if (!(element instanceof HTMLElement) || isCommentUiElement(element)) {
          continue;
        }

        if ((element.dataset.cid ?? "") === "") {
          element.dataset.cid = `t${String(cidNextRef.current++)}`;
        }

        if (element.dataset.cid) {
          nextAnchors.set(element.dataset.cid, element);
        }
      }

      return nextAnchors;
    };

    const assignAnchors = () => {
      if (isDisposed) {
        return;
      }

      const nextAnchors = collectAnchors();
      setAnchorsByCid(nextAnchors);
      setIsAnchorsReady(true);
    };

    const onCaptureClick = (event: MouseEvent) => {
      if (suppressClickUntilRef && Date.now() < suppressClickUntilRef.current) {
        event.preventDefault();
        event.stopPropagation();

        return;
      }

      const target = event.target;

      if (!(target instanceof Element)) {
        return;
      }

      const badge = target.closest<HTMLButtonElement>(".c-badge");

      if (!badge) {
        return;
      }

      event.preventDefault();
      event.stopPropagation();

      const targetCid = badge.dataset.badgeCid ?? "";

      if (!targetCid) {
        return;
      }

      let latest: ElementComment | null = null;

      for (const candidate of commentsRef.current) {
        if (candidate.resolved || candidate.targetId !== targetCid) {
          continue;
        }

        if (!latest || candidate.id > latest.id) {
          latest = candidate;
        }
      }

      if (latest) {
        onBadgeSelectRef.current(latest.id);
      }
    };

    main.addEventListener("click", onCaptureClick, { capture: true });

    // DOM 採番だけは即座に行い、state 反映はマイクロタスクで完了させる
    const initialAnchors = collectAnchors();
    queueMicrotask(() => {
      if (isDisposed) {
        return;
      }

      setAnchorsByCid(initialAnchors);
      setIsAnchorsReady(true);
    });

    const observer = new MutationObserver((records) => {
      if (records.every((record) => isIgnorableMutation(record))) {
        return;
      }

      if (rewireTimer) {
        clearTimeout(rewireTimer);
      }

      rewireTimer = setTimeout(() => {
        rewireTimer = null;
        assignAnchors();
      }, REWIRE_DEBOUNCE_MS);
    });

    observer.observe(main, { childList: true, subtree: true });

    return () => {
      isDisposed = true;
      main.removeEventListener("click", onCaptureClick, true);

      if (rewireTimer) {
        clearTimeout(rewireTimer);
      }

      observer.disconnect();

      for (const badge of main.querySelectorAll(".c-badge")) {
        badge.remove();
      }

      for (const element of main.querySelectorAll(".commentable")) {
        element.classList.remove("commentable");
      }
    };
  }, [mainRef, suppressClickUntilRef, targetSelector]);

  const comments = useMemo(() => {
    if (!isAnchorsReady) {
      return rawComments;
    }

    return reanchorComments(rawComments, anchorsByCid);
  }, [anchorsByCid, isAnchorsReady, rawComments]);

  useEffect(() => {
    commentsRef.current = comments;
  }, [comments]);

  // コメントモード中のみ対象要素の右上に吹き出しバッジを配置する
  useEffect(() => {
    if (!isAnchorsReady) {
      return;
    }

    const openCounts = new Map<string, number>();

    for (const comment of comments) {
      if (comment.resolved) {
        continue;
      }

      openCounts.set(comment.targetId, (openCounts.get(comment.targetId) ?? 0) + 1);
    }

    for (const [cid, element] of anchorsByCid) {
      if (isCommentUiElement(element)) {
        continue;
      }

      const count = isModeActive ? (openCounts.get(cid) ?? 0) : 0;
      let badge = findDirectBadge(element);

      if (count > 0 && canHostBadge(element)) {
        element.classList.add("commentable");

        if (!badge) {
          const button = document.createElement("button");
          button.type = "button";
          button.className = "c-badge";
          button.append(createBubbleIcon());
          element.append(button);
          badge = button;
        }

        badge.dataset.badgeCid = cid;
        badge.setAttribute("aria-label", `コメント ${String(count)}件`);
      } else {
        badge?.remove();
        element.classList.remove("commentable");
      }
    }
  }, [anchorsByCid, comments, isAnchorsReady, isModeActive]);

  return { anchorsByCid, comments };
}

function canHostBadge(element: HTMLElement): boolean {
  return !NON_CONTAINER_TAGS.has(element.tagName) && !element.closest("a, button, summary");
}

function createBubbleIcon(): SVGSVGElement {
  const svg = document.createElementNS(SVG_NS, "svg");
  svg.setAttribute("viewBox", "0 0 24 24");
  svg.setAttribute("width", "12");
  svg.setAttribute("height", "12");
  svg.setAttribute("fill", "currentColor");
  svg.setAttribute("aria-hidden", "true");

  const path = document.createElementNS(SVG_NS, "path");
  path.setAttribute("d", BUBBLE_PATH_D);
  svg.append(path);

  return svg;
}

function findDirectBadge(element: HTMLElement): HTMLElement | null {
  for (const child of element.children) {
    if (child instanceof HTMLElement && child.classList.contains("c-badge")) {
      return child;
    }
  }

  return null;
}

function isIgnorableMutation(record: MutationRecord): boolean {
  if (record.target instanceof Element && isCommentUiElement(record.target)) {
    return true;
  }

  const nodes = [...record.addedNodes, ...record.removedNodes];

  if (nodes.length === 0) {
    return true;
  }

  return nodes.every((node) => node instanceof HTMLElement && node.classList.contains("c-badge"));
}
