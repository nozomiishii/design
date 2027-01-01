import { useState } from "react";
import { fn } from "storybook/test";
import {
  CommentContextMenu,
  type ContextMenuRequest,
  DateDividedCommentList,
  type ElementComment,
} from ".";
import preview from "../../.storybook/preview";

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
    fp: "カードサンプル",
    id: 2,
    replica:
      '<div><p><strong>アクションボタン付き行</strong></p><button type="button">詳細を見る</button></div>',
    resolved: false,
    targetId: "sample-row",
    text: "ボタンも含めて安全に非インタラクティブなプレビューになります。",
    version: "",
  },
  {
    buildId: "storybook",
    createdAt: "2026-12-29T01:30:00.000Z",
    fp: "解決済みサンプル",
    id: 3,
    replica: "<p>修正済みの段落テキスト</p>",
    resolved: true,
    targetId: "sample-resolved",
    text: "長押しまたはコンテキストメニューキーで解決状態を切り替えられます。",
    version: "",
  },
];

function CommentListStage({
  initialMenuOpen = false,
  onSelect,
  onToggleResolved,
}: {
  initialMenuOpen?: boolean;
  onSelect: (comment: ElementComment) => void;
  onToggleResolved: (comment: ElementComment) => void;
}) {
  const [comments, setComments] = useState(SAMPLE_COMMENTS);
  const [menuRequest, setMenuRequest] = useState<ContextMenuRequest | null>(() =>
    initialMenuOpen && SAMPLE_COMMENTS[0]
      ? {
          anchor: { height: 120, left: 24, top: 80, width: 340 },
          comment: SAMPLE_COMMENTS[0],
        }
      : null,
  );

  const handleToggle = () => {
    if (!menuRequest) {
      return;
    }

    onToggleResolved(menuRequest.comment);
    setComments((previous) =>
      previous.map((item) =>
        item.id === menuRequest.comment.id ? { ...item, resolved: !item.resolved } : item,
      ),
    );
    setMenuRequest(null);
  };

  return (
    <main className="mx-auto max-w-[420px] bg-background px-6 py-8 font-sans text-text">
      <DateDividedCommentList
        comments={comments}
        focusCommentId={null}
        onItemLongPress={setMenuRequest}
        onItemSelect={onSelect}
      />
      {menuRequest ? (
        <CommentContextMenu
          anchor={menuRequest.anchor}
          comment={menuRequest.comment}
          error={null}
          isPending={false}
          onClose={() => {
            setMenuRequest(null);
          }}
          onToggleResolved={handleToggle}
        />
      ) : null}
    </main>
  );
}

const meta = preview.meta({
  args: {
    onSelect: fn(),
    onToggleResolved: fn(),
  },
  component: CommentListStage,
  title: "Components/ElementComments",
});

export default meta;

export const List = meta.story({});

export const ContextMenu = meta.story({
  args: {
    initialMenuOpen: true,
  },
});
