import type { ElementComment } from "./adapter";

const FINGERPRINT_MAX_LENGTH = 80;
const PARTIAL_MATCH_MIN_LENGTH = 8;
const REORDER_MATCH_MIN_LENGTH = 4;
const NON_BLOCK_DISPLAYS = new Set(["contents", "inline", "none"]);

export function cleanElementClone(element: HTMLElement): HTMLElement {
  const clone = element.cloneNode(true) as HTMLElement;
  clone.classList.remove("commentable", "c-selected");

  for (const selected of clone.querySelectorAll(".c-selected")) {
    selected.classList.remove("c-selected");
  }

  delete clone.dataset.cid;
  clone.removeAttribute("id");

  for (const commentUi of clone.querySelectorAll("[data-comment-ui], .c-badge")) {
    commentUi.remove();
  }

  for (const node of clone.querySelectorAll("[id]")) {
    node.removeAttribute("id");
  }

  for (const node of clone.querySelectorAll<HTMLElement>("[data-cid]")) {
    delete node.dataset.cid;
    node.classList.remove("commentable");
  }

  for (const anchor of clone.querySelectorAll("a")) {
    anchor.removeAttribute("href");
  }

  return clone;
}

export function fingerprintFromReplica(html: string | undefined): string {
  if (!html) {
    return "";
  }

  const parsed = new DOMParser().parseFromString(html, "text/html");

  return (parsed.body.textContent || "")
    .replaceAll(/\s+/g, " ")
    .trim()
    .slice(0, FINGERPRINT_MAX_LENGTH);
}

export function fingerprintOf(element: Element | null): string {
  if (!element) {
    return "";
  }

  const source = element instanceof HTMLElement ? cleanElementClone(element) : element;

  return (source.textContent || "").replaceAll(/\s+/g, " ").trim().slice(0, FINGERPRINT_MAX_LENGTH);
}

export function isCommentUiElement(element: Element): boolean {
  return Boolean(element.closest("[data-comment-ui], .c-badge"));
}

export function reanchorComments(
  rawComments: ElementComment[],
  anchorsByCid: ReadonlyMap<string, HTMLElement>,
): ElementComment[] {
  if (rawComments.length === 0) {
    return rawComments;
  }

  const isBlockish = (element: HTMLElement): boolean =>
    !NON_BLOCK_DISPLAYS.has(getComputedStyle(element).display);

  let cachedCandidates: null | { cid: string; element: HTMLElement; fp: string }[] = null;

  const getCandidates = () => {
    if (cachedCandidates) {
      return cachedCandidates;
    }

    const list: { cid: string; element: HTMLElement; fp: string }[] = [];

    for (const [cid, element] of anchorsByCid) {
      if (isBlockish(element)) {
        list.push({ cid, element, fp: fingerprintOf(element) });
      }
    }

    cachedCandidates = list;

    return list;
  };

  const findDeepest = (isMatch: (fp: string) => boolean): null | string => {
    let best: null | { cid: string; element: HTMLElement } = null;

    for (const candidate of getCandidates()) {
      if (!isMatch(candidate.fp)) {
        continue;
      }

      if (!best || best.element.contains(candidate.element)) {
        best = candidate;
      }
    }

    return best?.cid ?? null;
  };

  return rawComments.map((comment) => {
    const wantedFp = comment.fp || fingerprintFromReplica(comment.replica);

    if (!wantedFp) {
      return comment;
    }

    const directAnchor = anchorsByCid.get(comment.targetId);

    if (directAnchor && isBlockish(directAnchor) && fingerprintOf(directAnchor) === wantedFp) {
      return comment;
    }

    let matchedCid = findDeepest((fp) => fp === wantedFp);

    if (!matchedCid) {
      const normalizedWanted = normalizeForReorder(wantedFp);

      if (normalizedWanted.length >= REORDER_MATCH_MIN_LENGTH) {
        matchedCid = findDeepest((fp) =>
          hasSameCharMultiset(normalizeForReorder(fp), normalizedWanted),
        );
      }
    }

    if (!matchedCid && wantedFp.length >= PARTIAL_MATCH_MIN_LENGTH) {
      matchedCid = findDeepest(
        (fp) =>
          fp.length >= PARTIAL_MATCH_MIN_LENGTH && (fp.includes(wantedFp) || wantedFp.includes(fp)),
      );
    }

    if (matchedCid) {
      return matchedCid === comment.targetId ? comment : { ...comment, targetId: matchedCid };
    }

    return { ...comment, targetId: "" };
  });
}

export function serializeReplicaHtml(element: HTMLElement): string {
  const clone = cleanElementClone(element);

  if (element.tagName === "LI" && element.parentElement?.className) {
    const wrapper = document.createElement("div");
    wrapper.className = element.parentElement.className;
    wrapper.append(clone);

    return wrapper.outerHTML;
  }

  return clone.outerHTML;
}

function hasSameCharMultiset(a: string, b: string): boolean {
  if (a.length === 0 || a.length !== b.length) {
    return false;
  }

  const counts = new Map<string, number>();

  for (const ch of a) {
    counts.set(ch, (counts.get(ch) ?? 0) + 1);
  }

  for (const ch of b) {
    const count = counts.get(ch);

    if (!count) {
      return false;
    }

    if (count === 1) {
      counts.delete(ch);
    } else {
      counts.set(ch, count - 1);
    }
  }

  return counts.size === 0;
}

function normalizeForReorder(text: string): string {
  return text
    .replaceAll(/v\d+(?:\.\d+)+/gi, "")
    .replaceAll(/[\s·・,、.。:：;；'"“”‘’()（）[\]【】]/g, "")
    .toLowerCase();
}
