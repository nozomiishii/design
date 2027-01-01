import { getCssSelector } from "css-selector-generator";
import type { ElementComment } from "./adapter";

const FINGERPRINT_MAX_LENGTH = 80;
const NORMALIZED_MATCH_MIN_LENGTH = 4;
const PARTIAL_MATCH_MIN_LENGTH = 8;
const NON_BLOCK_DISPLAYS = new Set(["contents", "inline", "none"]);

interface TextCandidate {
  element: HTMLElement;
  fp: string;
}

export function cleanElementClone(element: HTMLElement): HTMLElement {
  const clone = element.cloneNode(true) as HTMLElement;
  clone.classList.remove("c-selected");

  for (const selected of clone.querySelectorAll(".c-selected")) {
    selected.classList.remove("c-selected");
  }

  for (const commentUi of clone.querySelectorAll("[data-comment-ui]")) {
    commentUi.remove();
  }

  clone.removeAttribute("id");

  for (const node of clone.querySelectorAll("[id]")) {
    node.removeAttribute("id");
  }

  for (const anchor of clone.querySelectorAll("a")) {
    anchor.removeAttribute("href");
  }

  return clone;
}

export function createTargetSelector(element: HTMLElement, root: HTMLElement): string {
  if (element === root || !root.contains(element)) {
    return "";
  }

  return getCssSelector(element, {
    blacklist: [/^\.c-selected$/],
    combineWithinSelector: false,
    ignoreGeneratedClassNames: true,
    maxCandidates: 100,
    maxCombinations: 100,
    root,
  });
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
  return Boolean(element.closest("[data-comment-ui]"));
}

export function resolveCommentAnchors(
  root: HTMLElement,
  comments: readonly ElementComment[],
): Map<number, HTMLElement> {
  const resolved = new Map<number, HTMLElement>();

  if (comments.length === 0) {
    return resolved;
  }

  let cachedCandidates: null | TextCandidate[] = null;
  const getCandidates = () => {
    cachedCandidates ??= collectTextCandidates(root);

    return cachedCandidates;
  };

  for (const comment of comments) {
    const target = resolveWithCandidates(root, comment, getCandidates);

    if (target) {
      resolved.set(comment.id, target);
    }
  }

  return resolved;
}

export function resolveTargetElement(
  root: HTMLElement,
  comment: Pick<ElementComment, "fp" | "replica" | "targetId">,
): HTMLElement | null {
  return resolveWithCandidates(root, comment, () => collectTextCandidates(root));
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

function collectTextCandidates(root: HTMLElement): TextCandidate[] {
  const list: TextCandidate[] = [];

  for (const node of root.querySelectorAll("*")) {
    if (node instanceof HTMLElement && isAnchorableElement(node)) {
      list.push({ element: node, fp: fingerprintOf(node) });
    }
  }

  return list;
}

function findDeepestCandidate(
  candidates: readonly TextCandidate[],
  isMatch: (fp: string) => boolean,
): HTMLElement | null {
  let best: HTMLElement | null = null;

  for (const candidate of candidates) {
    if (!isMatch(candidate.fp)) {
      continue;
    }

    if (!best || best.contains(candidate.element)) {
      best = candidate.element;
    }
  }

  return best;
}

function isAnchorableElement(element: HTMLElement): boolean {
  if (isCommentUiElement(element)) {
    return false;
  }

  return !NON_BLOCK_DISPLAYS.has(getComputedStyle(element).display);
}

function normalizeText(text: string): string {
  return text.replaceAll(/[\s·・,、.。:：;；'"“”‘’()（）[\]【】]/g, "").toLowerCase();
}

function queryDirectAnchor(root: HTMLElement, selector: string): HTMLElement | null {
  const trimmed = selector.trim();

  if (!trimmed) {
    return null;
  }

  try {
    const match = root.querySelector(trimmed);

    return match instanceof HTMLElement && isAnchorableElement(match) ? match : null;
  } catch {
    return null;
  }
}

function resolveWithCandidates(
  root: HTMLElement,
  comment: Pick<ElementComment, "fp" | "replica" | "targetId">,
  getCandidates: () => readonly TextCandidate[],
): HTMLElement | null {
  const direct = queryDirectAnchor(root, comment.targetId);
  const wantedFp = comment.fp || fingerprintFromReplica(comment.replica);

  if (!wantedFp) {
    return direct;
  }

  const normalizedWanted = normalizeText(wantedFp);

  if (direct) {
    const directFp = fingerprintOf(direct);

    if (directFp === wantedFp || normalizeText(directFp) === normalizedWanted) {
      return direct;
    }
  }

  const candidates = getCandidates();
  let matched = findDeepestCandidate(candidates, (fp) => fp === wantedFp);

  if (!matched && normalizedWanted.length >= NORMALIZED_MATCH_MIN_LENGTH) {
    matched = findDeepestCandidate(candidates, (fp) => normalizeText(fp) === normalizedWanted);
  }

  if (!matched && wantedFp.length >= PARTIAL_MATCH_MIN_LENGTH) {
    matched = findDeepestCandidate(
      candidates,
      (fp) =>
        fp.length >= PARTIAL_MATCH_MIN_LENGTH && (fp.includes(wantedFp) || wantedFp.includes(fp)),
    );
  }

  return matched ?? direct;
}
