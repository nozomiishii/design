import { useReducedMotion } from "motion/react";
import {
  type ReactNode,
  type RefObject,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import type { ElementComment, ElementCommentsAdapter } from "./adapter";
import type { ContextMenuAnchor, ContextMenuRequest } from "./comment-list-item";
import { CommentAnchorBadges } from "./comment-anchor-badges";
import { CommentContextMenu } from "./comment-context-menu";
import { CommentInputTooltip, type CommentSendState } from "./comment-input-tooltip";
import { CommentIsland } from "./comment-island";
import { createTargetSelector, fingerprintOf, serializeReplicaHtml } from "./dom-anchor";
import { CommentModeFrame } from "./shaders/comment-mode-frame";
import { useCommentAnchors } from "./use-comment-anchors";
import { useCommentGestures } from "./use-comment-gestures";

const HIGHLIGHT_DURATION_MS = 1800;
const FOCUS_COMMENT_DURATION_MS = 2600;
const SENT_FLASH_DURATION_MS = 1050;
const TIP_CLOSE_DURATION_MS = 180;
const LIST_CLOSE_CLICK_SUPPRESS_MS = 400;

export interface ElementCommentsProviderProps {
  adapter: ElementCommentsAdapter;
  appVersion?: string;
  buildId?: string;
  children: ReactNode;
  isReducedMotion?: boolean;
  mainRef: RefObject<HTMLElement | null>;
}

export function ElementCommentsProvider({
  adapter,
  appVersion = "",
  buildId = "",
  children,
  isReducedMotion: isReducedMotionProp = false,
  mainRef,
}: ElementCommentsProviderProps) {
  const adapterRef = useRef(adapter);
  const isMountedRef = useRef(true);

  useEffect(() => {
    adapterRef.current = adapter;
  }, [adapter]);

  useEffect(() => {
    isMountedRef.current = true;

    return () => {
      isMountedRef.current = false;
    };
  }, []);

  const [rawComments, setRawComments] = useState<ElementComment[]>([]);
  const [hasLoadedComments, setHasLoadedComments] = useState(false);
  const [isModeActive, setIsModeActive] = useState(false);
  const [selectedElement, setSelectedElement] = useState<HTMLElement | null>(null);
  const [isListOpen, setIsListOpen] = useState(false);
  const [focusCommentId, setFocusCommentId] = useState<null | number>(null);

  const [input, setInput] = useState("");
  const [sendState, setSendState] = useState<CommentSendState>("idle");
  const [sendError, setSendError] = useState<null | string>(null);
  const [isTipClosing, setIsTipClosing] = useState(false);
  const [tipPopKey, setTipPopKey] = useState(0);

  const [menuTargetId, setMenuTargetId] = useState<null | number>(null);
  const [menuAnchor, setMenuAnchor] = useState<ContextMenuAnchor | null>(null);
  const [menuError, setMenuError] = useState<null | string>(null);
  const [isResolvePending, setIsResolvePending] = useState(false);

  const isSystemReducedMotion = Boolean(useReducedMotion());
  const isReducedMotion = isReducedMotionProp || isSystemReducedMotion;

  const isModeActiveRef = useRef(false);
  const selectedRef = useRef<HTMLElement | null>(null);
  const highlightedElementRef = useRef<HTMLElement | null>(null);
  const draftsRef = useRef(new WeakMap<HTMLElement, string>());
  const suppressClickUntilRef = useRef(0);

  const highlightTimerRef = useRef<null | ReturnType<typeof setTimeout>>(null);
  const focusTimerRef = useRef<null | ReturnType<typeof setTimeout>>(null);
  const sentTimerRef = useRef<null | ReturnType<typeof setTimeout>>(null);
  const tipCloseTimerRef = useRef<null | ReturnType<typeof setTimeout>>(null);

  useEffect(() => {
    isModeActiveRef.current = isModeActive;
  }, [isModeActive]);

  useEffect(() => {
    selectedRef.current = selectedElement;
  }, [selectedElement]);

  // 初回ロードおよび adapter 変更時のコメント一覧取得
  const reloadComments = useCallback(async (): Promise<ElementComment[] | null> => {
    try {
      const result = await adapterRef.current.listComments();

      if (!isMountedRef.current) {
        return null;
      }

      setRawComments(result.comments);
      setHasLoadedComments(true);

      return result.comments;
    } catch {
      return null;
    }
  }, []);

  useEffect(() => {
    let isCancelled = false;

    const load = async () => {
      try {
        const result = await adapterRef.current.listComments();

        if (isCancelled) {
          return;
        }

        setRawComments(result.comments);
        setHasLoadedComments(true);
      } catch {
        // 取得失敗時は空一覧のまま継続する。
      }
    };

    void load();

    return () => {
      isCancelled = true;
    };
  }, [adapter]);

  // タイマーと DOM 選択クラスのアンマウント時クリーンアップ
  useEffect(() => {
    return () => {
      if (highlightTimerRef.current) {
        clearTimeout(highlightTimerRef.current);
      }

      if (focusTimerRef.current) {
        clearTimeout(focusTimerRef.current);
      }

      if (sentTimerRef.current) {
        clearTimeout(sentTimerRef.current);
      }

      if (tipCloseTimerRef.current) {
        clearTimeout(tipCloseTimerRef.current);
      }

      selectedRef.current?.classList.remove("c-selected");
      highlightedElementRef.current?.classList.remove("c-selected");
    };
  }, []);

  // body.comment-mode の同期
  useEffect(() => {
    document.body.classList.toggle("comment-mode", isModeActive);

    return () => {
      document.body.classList.remove("comment-mode");
    };
  }, [isModeActive]);

  const clearSelectedClass = useCallback(() => {
    selectedRef.current?.classList.remove("c-selected");
    selectedRef.current = null;
  }, []);

  const clearTarget = useCallback(
    (isImmediate = false) => {
      if (sentTimerRef.current) {
        clearTimeout(sentTimerRef.current);
        sentTimerRef.current = null;
      }

      if (tipCloseTimerRef.current) {
        clearTimeout(tipCloseTimerRef.current);
        tipCloseTimerRef.current = null;
      }

      const finish = () => {
        setIsTipClosing(false);
        setSendState("idle");
        setSendError(null);
        setInput("");
        setSelectedElement(null);
        clearSelectedClass();
      };

      if (isImmediate || !selectedRef.current) {
        finish();

        return;
      }

      setIsTipClosing(true);
      tipCloseTimerRef.current = setTimeout(() => {
        tipCloseTimerRef.current = null;
        finish();
      }, TIP_CLOSE_DURATION_MS);
    },
    [clearSelectedClass],
  );

  const handleClearTargetAnimated = useCallback(() => {
    clearTarget(false);
  }, [clearTarget]);

  const handleOutOfView = useCallback(() => {
    if (!tipCloseTimerRef.current) {
      clearTarget(false);
    }
  }, [clearTarget]);

  const pickTarget = useCallback(
    (element: HTMLElement) => {
      clearSelectedClass();
      selectedRef.current = element;
      element.classList.add("c-selected");

      setInput(draftsRef.current.get(element) ?? "");
      setSendState("idle");
      setSendError(null);
      setIsTipClosing(false);

      if (sentTimerRef.current) {
        clearTimeout(sentTimerRef.current);
        sentTimerRef.current = null;
      }

      if (tipCloseTimerRef.current) {
        clearTimeout(tipCloseTimerRef.current);
        tipCloseTimerRef.current = null;
      }

      setSelectedElement(element);
      setTipPopKey((previous) => previous + 1);
    },
    [clearSelectedClass],
  );

  const closeContextMenu = useCallback(() => {
    setMenuTargetId(null);
    setMenuAnchor(null);
    setMenuError(null);
  }, []);

  const clearFocusComment = useCallback(() => {
    if (focusTimerRef.current) {
      clearTimeout(focusTimerRef.current);
      focusTimerRef.current = null;
    }
    setFocusCommentId(null);
  }, []);

  const closeList = useCallback(() => {
    setIsListOpen(false);
    clearFocusComment();
    closeContextMenu();
  }, [clearFocusComment, closeContextMenu]);

  const toggleMode = useCallback(() => {
    if (isModeActiveRef.current) {
      isModeActiveRef.current = false;
      setIsModeActive(false);
      clearTarget(true);
      closeList();

      return;
    }

    isModeActiveRef.current = true;
    setIsModeActive(true);
  }, [clearTarget, closeList]);

  const handleBadgeSelect = useCallback(
    (commentId: number) => {
      if (Date.now() < suppressClickUntilRef.current) {
        return;
      }

      if (selectedRef.current) {
        clearTarget(true);
      }

      setFocusCommentId(commentId);
      setIsListOpen(true);

      if (focusTimerRef.current) {
        clearTimeout(focusTimerRef.current);
      }

      focusTimerRef.current = setTimeout(() => {
        focusTimerRef.current = null;
        setFocusCommentId(null);
      }, FOCUS_COMMENT_DURATION_MS);
    },
    [clearTarget],
  );

  const { anchorsByCommentId, badges } = useCommentAnchors({ mainRef, rawComments });

  const openComments = useMemo(
    () => rawComments.filter((comment) => !comment.resolved),
    [rawComments],
  );
  const openNewestFirst = useMemo(() => openComments.toReversed(), [openComments]);
  const isEffectiveListOpen =
    isModeActive && isListOpen && (!hasLoadedComments || openComments.length > 0);

  const menuTarget =
    isEffectiveListOpen && menuTargetId !== null
      ? (rawComments.find((comment) => comment.id === menuTargetId) ?? null)
      : null;

  useCommentGestures({
    hasContextMenu: menuTarget !== null,
    hasSelectedElement: selectedElement !== null,
    isListOpen: isEffectiveListOpen,
    isModeActive,
    mainRef,
    onClearTarget: handleClearTargetAnimated,
    onPickTarget: pickTarget,
    onToggleMode: toggleMode,
    suppressClickUntilRef,
  });

  const highlightElement = useCallback((element: HTMLElement) => {
    if (highlightTimerRef.current) {
      clearTimeout(highlightTimerRef.current);
      highlightTimerRef.current = null;
    }

    if (
      highlightedElementRef.current &&
      highlightedElementRef.current !== element &&
      highlightedElementRef.current !== selectedRef.current
    ) {
      highlightedElementRef.current.classList.remove("c-selected");
    }

    highlightedElementRef.current = element;
    element.classList.add("c-selected");
    highlightTimerRef.current = setTimeout(() => {
      highlightTimerRef.current = null;

      if (highlightedElementRef.current === element) {
        highlightedElementRef.current = null;
      }

      if (selectedRef.current !== element) {
        element.classList.remove("c-selected");
      }
    }, HIGHLIGHT_DURATION_MS);
  }, []);

  const handleDraftChange = useCallback((value: string) => {
    setInput(value);
    const target = selectedRef.current;

    if (!target) {
      return;
    }

    if (value) {
      draftsRef.current.set(target, value);
    } else {
      draftsRef.current.delete(target);
    }
  }, []);

  const handleSend = useCallback(() => {
    if (sendState !== "idle" || !selectedElement) {
      return;
    }

    const trimmed = input.trim();

    if (!trimmed) {
      return;
    }

    const targetElement = selectedElement;
    const root = mainRef.current;
    const targetSelector = root ? createTargetSelector(targetElement, root) : "";

    setSendError(null);
    setSendState("sending");

    const submit = async () => {
      try {
        await adapterRef.current.addComment({
          buildId,
          fp: fingerprintOf(targetElement),
          replica: serializeReplicaHtml(targetElement),
          targetId: targetSelector,
          text: trimmed,
          version: appVersion,
        });
      } catch {
        if (!isMountedRef.current || selectedRef.current !== targetElement) {
          return;
        }

        setSendState("idle");
        setSendError("送信できませんでした。通信状態を確認して、もう一度送ってください。");

        return;
      }

      draftsRef.current.delete(targetElement);
      void reloadComments();

      if (!isMountedRef.current || selectedRef.current !== targetElement) {
        return;
      }

      setSendState("sent");
      sentTimerRef.current = setTimeout(() => {
        sentTimerRef.current = null;

        if (isMountedRef.current && selectedRef.current === targetElement) {
          clearTarget(false);
        }
      }, SENT_FLASH_DURATION_MS);
    };

    void submit();
  }, [
    appVersion,
    buildId,
    clearTarget,
    input,
    mainRef,
    reloadComments,
    selectedElement,
    sendState,
  ]);

  const handleOpenContextMenu = useCallback((request: ContextMenuRequest) => {
    try {
      getSelection()?.removeAllRanges();
    } catch {
      // 選択解除できない環境では何もしない。
    }

    setMenuError(null);
    setMenuAnchor(request.anchor);
    setMenuTargetId(request.comment.id);
  }, []);

  const handleToggleResolved = useCallback(() => {
    if (!menuTarget || isResolvePending) {
      return;
    }

    const targetId = menuTarget.id;
    const isNextResolved = !menuTarget.resolved;
    setIsResolvePending(true);

    const update = async () => {
      try {
        await adapterRef.current.setCommentResolved({
          id: targetId,
          resolved: isNextResolved,
        });
      } catch (error: unknown) {
        if (!isMountedRef.current) {
          return;
        }

        const message = error instanceof Error ? error.message : String(error);
        setMenuError(`更新に失敗しました: ${message}`);
        setIsResolvePending(false);

        return;
      }

      if (!isMountedRef.current) {
        return;
      }

      closeContextMenu();
      setIsResolvePending(false);

      const updatedComments = await reloadComments();

      if (updatedComments?.every((comment) => comment.resolved)) {
        closeList();
      }
    };

    void update();
  }, [closeContextMenu, closeList, isResolvePending, menuTarget, reloadComments]);

  const handleItemJump = useCallback(
    (comment: ElementComment) => {
      const element = anchorsByCommentId.get(comment.id);
      closeList();

      if (!element) {
        return;
      }

      element.scrollIntoView({
        behavior: isReducedMotion ? "auto" : "smooth",
        block: "center",
      });
      highlightElement(element);
    },
    [anchorsByCommentId, closeList, highlightElement, isReducedMotion],
  );

  return (
    <>
      {children}

      {isModeActive ? <CommentAnchorBadges badges={badges} onSelect={handleBadgeSelect} /> : null}

      {isModeActive && !selectedElement ? (
        <CommentIsland
          comments={openNewestFirst}
          focusCommentId={focusCommentId}
          isOpen={isEffectiveListOpen}
          isReducedMotion={isReducedMotion}
          onExpandedChange={(isNextOpen) => {
            setIsListOpen(isNextOpen);

            if (isNextOpen) {
              return;
            }

            // 外側タップで一覧を閉じた直後の click が背面の要素選択・リンク遷移へ貫通しないように抑止する。
            suppressClickUntilRef.current = Date.now() + LIST_CLOSE_CLICK_SUPPRESS_MS;
            clearFocusComment();
            closeContextMenu();
          }}
          onItemJump={handleItemJump}
          onItemLongPress={handleOpenContextMenu}
        />
      ) : null}

      {isModeActive ? (
        <CommentModeFrame
          animated={!isReducedMotion}
          className="fixed inset-0 z-55"
          style={isEffectiveListOpen ? { visibility: "hidden" } : undefined}
        />
      ) : null}

      {isModeActive ? (
        <CommentInputTooltip
          error={sendError}
          isClosing={isTipClosing}
          isReducedMotion={isReducedMotion}
          onChange={handleDraftChange}
          onOutOfView={handleOutOfView}
          onSend={handleSend}
          popKey={tipPopKey}
          selectedElement={selectedElement}
          sendState={sendState}
          value={input}
        />
      ) : null}

      {menuTarget ? (
        <CommentContextMenu
          anchor={menuAnchor}
          comment={menuTarget}
          error={menuError}
          isPending={isResolvePending}
          onClose={closeContextMenu}
          onToggleResolved={handleToggleResolved}
        />
      ) : null}
    </>
  );
}
