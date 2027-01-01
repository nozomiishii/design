import { useState } from "react";
import { fn } from "storybook/test";
import { CommentContextMenu, CommentIsland, type ContextMenuRequest, type ElementComment } from ".";
import preview from "../../.storybook/preview";

// 通常の Storybook 表示ではアニメーションを見せ、Vitest の VRT 撮影時だけ静止させる。
const isTestMode = import.meta.env.MODE === "test";

const SAMPLE_COMMENTS: ElementComment[] = [
  {
    buildId: "storybook",
    createdAt: "2026-12-28T01:15:00.000Z",
    fp: "見出しのサンプル",
    id: 1,
    replica: "<h2>見出しのサンプル</h2>",
    resolved: false,
    targetId: "sample-heading",
    text: "この見出しのサイズ感を少し大きくしたいです。",
    version: "",
  },
  {
    buildId: "storybook",
    createdAt: "2026-12-29T01:00:00.000Z",
    fp: "行のサンプル",
    id: 2,
    replica: "<div><p><strong>行のサンプル</strong></p><p>説明文がここに入ります。</p></div>",
    resolved: false,
    targetId: "sample-row",
    text: "ピルをタップして開閉でき、項目長押しで解決済みへ切り替えられます。",
    version: "",
  },
];

function IslandStage({
  initialComments = SAMPLE_COMMENTS,
  initialOpen = false,
  isReducedMotion = isTestMode,
  onItemJump,
}: {
  initialComments?: ElementComment[];
  initialOpen?: boolean;
  isReducedMotion?: boolean;
  onItemJump: (comment: ElementComment) => void;
}) {
  const [comments, setComments] = useState(initialComments);
  const [isOpen, setIsOpen] = useState(initialOpen);
  const [menuRequest, setMenuRequest] = useState<ContextMenuRequest | null>(null);

  return (
    <main className="min-h-screen bg-background px-6 pt-24 pb-12 font-sans text-text">
      <CommentIsland
        comments={comments}
        focusCommentId={null}
        isOpen={isOpen}
        isReducedMotion={isReducedMotion}
        onExpandedChange={setIsOpen}
        onItemJump={onItemJump}
        onItemLongPress={setMenuRequest}
      />
      <p className="mx-auto max-w-[420px] text-center text-sm/sm text-[#6e6a65]">
        上部のピルをタップまたは長押しすると、物理バネでコメント一覧が開きます。
      </p>
      {menuRequest ? (
        <CommentContextMenu
          anchor={menuRequest.anchor}
          comment={menuRequest.comment}
          error={null}
          isPending={false}
          onClose={() => {
            setMenuRequest(null);
          }}
          onToggleResolved={() => {
            setComments((previous) =>
              previous.filter((item) => item.id !== menuRequest.comment.id),
            );
            setMenuRequest(null);
          }}
        />
      ) : null}
    </main>
  );
}

const meta = preview.meta({
  args: {
    isReducedMotion: isTestMode,
    onItemJump: fn(),
  },
  component: IslandStage,
  title: "Components/ElementComments/Island",
});

export default meta;

export const Compact = meta.story({});

export const Expanded = meta.story({
  args: {
    initialOpen: true,
  },
});

export const Idle = meta.story({
  args: {
    initialComments: [],
  },
});
