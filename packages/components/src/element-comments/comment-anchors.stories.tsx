import { useEffect, useMemo, useRef, useState } from "react";
import { expect, fn, waitFor } from "storybook/test";
import {
  CommentAnchorBadges,
  createMemoryElementCommentsAdapter,
  type ElementComment,
  useCommentAnchors,
} from ".";
import preview from "../../.storybook/preview";

const INITIAL_COMMENTS: ElementComment[] = [
  {
    buildId: "storybook",
    createdAt: "2026-12-29T01:00:00.000Z",
    fp: "見出しのサンプル",
    id: 1,
    replica: "<h2>見出しのサンプル</h2>",
    resolved: false,
    targetId: "h2",
    text: "見出しの余白を少し広げたいです。",
    version: "",
  },
  {
    buildId: "storybook",
    createdAt: "2026-12-29T01:20:00.000Z",
    fp: "カード項目 その1説明文がここに入ります。",
    id: 2,
    replica: "<div><p>カード項目 その1</p><p>説明文がここに入ります。</p></div>",
    resolved: false,
    targetId: "stale-card-selector",
    text: "1 件目のコメントです。",
    version: "",
  },
  {
    buildId: "storybook",
    createdAt: "2026-12-29T01:40:00.000Z",
    fp: "カード項目 その1説明文がここに入ります。",
    id: 3,
    replica: "<div><p>カード項目 その1</p><p>説明文がここに入ります。</p></div>",
    resolved: false,
    targetId: "stale-card-selector",
    text: "同じ要素への 2 件目のコメントです。",
    version: "",
  },
  {
    buildId: "storybook",
    createdAt: "2026-12-29T02:00:00.000Z",
    fp: "カード項目 その2解決済みコメントだけの行です。",
    id: 4,
    replica: "<div><p>カード項目 その2</p><p>解決済みコメントだけの行です。</p></div>",
    resolved: true,
    targetId: "stale-resolved-selector",
    text: "解決済みのためバッジは出ません。",
    version: "",
  },
];

function AnchorsStage({
  initialModeActive = true,
  onBadgeSelect,
}: {
  initialModeActive?: boolean;
  onBadgeSelect: (commentId: number) => void;
}) {
  const mainRef = useRef<HTMLElement | null>(null);
  const adapter = useMemo(() => createMemoryElementCommentsAdapter(INITIAL_COMMENTS), []);
  const [rawComments, setRawComments] = useState<ElementComment[]>([]);
  const [isModeActive, setIsModeActive] = useState(initialModeActive);
  const [selectedCommentId, setSelectedCommentId] = useState<null | number>(null);

  useEffect(() => {
    let isCancelled = false;

    void adapter.listComments().then((result) => {
      if (!isCancelled) {
        setRawComments(result.comments);
      }
    });

    return () => {
      isCancelled = true;
    };
  }, [adapter]);

  const { badges } = useCommentAnchors({ mainRef, rawComments });

  return (
    <div className="min-h-screen bg-background px-6 py-10 font-sans text-text">
      <div className="mx-auto mb-6 flex max-w-[520px] items-center justify-between gap-3 rounded-xl border border-[#ece8df] bg-white px-4 py-3 text-sm/sm">
        <span className="text-[#6e6a65]">
          {selectedCommentId === null
            ? "バッジを押すと最新の未解決コメント ID が通知されます。"
            : `選択したコメント ID: #${String(selectedCommentId)}`}
        </span>
        <button
          className="shrink-0 cursor-pointer rounded-full border border-[#d6d0c6] bg-white px-3 py-1 text-xs/xs font-semibold text-text hover:bg-[#f6f3ee]"
          onClick={() => {
            setIsModeActive((previous) => !previous);
          }}
          type="button"
        >
          {isModeActive ? "モード終了" : "モード開始"}
        </button>
      </div>

      <main className="mx-auto flex max-w-[520px] flex-col gap-5" ref={mainRef}>
        <h2 className="text-xl/xl font-bold">見出しのサンプル</h2>
        <div className="rounded-xl border border-[#ece8df] bg-white p-4" data-comment-row="">
          <p className="font-bold">カード項目 その1</p>
          <p className="text-sm/sm text-[#6e6a65]">説明文がここに入ります。</p>
        </div>
        <div className="rounded-xl border border-[#ece8df] bg-white p-4" data-comment-row="">
          <p className="font-bold">カード項目 その2</p>
          <p className="text-sm/sm text-[#6e6a65]">解決済みコメントだけの行です。</p>
        </div>
      </main>

      {isModeActive ? (
        <CommentAnchorBadges
          badges={badges}
          onSelect={(commentId) => {
            setSelectedCommentId(commentId);
            onBadgeSelect(commentId);
          }}
        />
      ) : null}
    </div>
  );
}

const meta = preview.meta({
  args: {
    onBadgeSelect: fn(),
  },
  component: AnchorsStage,
  title: "Components/ElementComments/Anchors",
});

export default meta;

export const Active = meta.story({
  play: async ({ canvasElement }) => {
    await waitFor(async () => {
      const badges = document.querySelectorAll<HTMLButtonElement>("[data-comment-badge]");
      const headingRect = canvasElement.querySelector("h2")?.getBoundingClientRect();
      const cardRect = canvasElement.querySelector("[data-comment-row]")?.getBoundingClientRect();

      await expect(badges).toHaveLength(2);
      await expect(badges[0]?.getAttribute("aria-label")).toBe(
        "「見出しのサンプル」のコメント 1件",
      );
      await expect(badges[1]?.getAttribute("aria-label")).toBe(
        "「カード項目 その1説明文がここに入ります。」のコメント 2件",
      );
      await expect(badges[0]?.style.visibility).toBe("visible");
      await expect(badges[1]?.style.visibility).toBe("visible");
      await expect(
        Math.abs((badges[0]?.getBoundingClientRect().right ?? 0) - (headingRect?.right ?? 0)),
      ).toBeLessThanOrEqual(2);
      await expect(
        Math.abs((badges[1]?.getBoundingClientRect().right ?? 0) - (cardRect?.right ?? 0)),
      ).toBeLessThanOrEqual(2);
    });
  },
});

export const Inactive = meta.story({
  args: {
    initialModeActive: false,
  },
  play: async () => {
    await waitFor(async () => {
      const badges = document.querySelectorAll<HTMLButtonElement>("[data-comment-badge]");
      await expect(badges).toHaveLength(0);
    });
  },
});
