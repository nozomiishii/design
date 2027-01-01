import { useMemo, useRef } from "react";
import { expect, userEvent, waitFor } from "storybook/test";
import type { ElementComment } from "./adapter";
import preview from "../../.storybook/preview";
import { ElementCommentsProvider } from "./element-comments";
import { createMemoryElementCommentsAdapter } from "./memory-adapter";

// 通常の Storybook 表示ではアニメーションを見せ、Vitest の VRT 撮影時だけ静止させる。
const isTestMode = import.meta.env.MODE === "test";

const SAMPLE_COMMENTS: ElementComment[] = [
  {
    buildId: "storybook",
    createdAt: "2026-12-29T10:00:00.000Z",
    fp: "見出しのサンプル",
    id: 1,
    replica: "<h2>見出しのサンプル</h2>",
    resolved: false,
    targetId: "h2",
    text: "この見出しへのサンプルコメントです。",
    version: "",
  },
  {
    buildId: "storybook",
    createdAt: "2026-12-29T10:30:00.000Z",
    fp: "行のサンプル その1説明文がここに入ります。",
    id: 2,
    replica: "<div><p>行のサンプル その1</p><p>説明文がここに入ります。</p></div>",
    resolved: false,
    targetId: "stale-sample-row",
    text: "行へのサンプルコメントです。長押しで解決済みにできます。",
    version: "",
  },
];

function ElementCommentsDemo({ isReducedMotion = isTestMode }: { isReducedMotion?: boolean }) {
  const mainRef = useRef<HTMLElement | null>(null);
  const adapter = useMemo(() => createMemoryElementCommentsAdapter(SAMPLE_COMMENTS), []);

  return (
    <ElementCommentsProvider
      adapter={adapter}
      buildId="storybook"
      isReducedMotion={isReducedMotion}
      mainRef={mainRef}
    >
      <main
        className="mx-auto flex max-w-[640px] flex-col gap-4 px-6 pt-24 pb-12 font-sans text-[#1a1718]"
        ref={mainRef}
      >
        <h1 className="text-2xl/2xl font-bold">要素コメントのデモ</h1>
        <p>
          コメントモードへは 3本指タップ、または「C」キー単独で入ります。
          モード中は要素をタップして選び、入力ボックスからコメントを書けます。
          上部のピルをタップすると一覧が開き、項目の長押しで解決済みにできます。
        </p>
        <h2 className="text-xl/xl font-bold">見出しのサンプル</h2>
        <p>見出しの下の本文です。段落もそのままコメント対象になります。</p>
        <div className="rounded-xl border border-[#ece8df] p-4" data-comment-row="">
          <p className="font-bold">行のサンプル その1</p>
          <p>説明文がここに入ります。</p>
        </div>
        <div className="rounded-xl border border-[#ece8df] p-4" data-comment-row="">
          <p className="font-bold">行のサンプル その2</p>
          <p>こちらはコメントが付いていない行です。</p>
        </div>
        <ul className="pl-5">
          <li>リスト項目のサンプル その1</li>
          <li>リスト項目のサンプル その2</li>
        </ul>
      </main>
    </ElementCommentsProvider>
  );
}

const meta = preview.meta({
  args: {
    isReducedMotion: isTestMode,
  },
  component: ElementCommentsDemo,
  title: "Components/ElementComments/Demo",
});

export default meta;

export const Default = meta.story({});

export const CommentMode = meta.story({
  play: async ({ canvasElement }) => {
    await userEvent.keyboard("c");

    await waitFor(async () => {
      const badges = document.querySelectorAll<HTMLButtonElement>("[data-comment-badge]");
      await expect(badges).toHaveLength(2);
    });

    const targetRow = canvasElement.querySelectorAll<HTMLElement>("[data-comment-row]")[1];

    if (!targetRow) {
      throw new Error("2 番目のサンプル行が見つかりませんでした");
    }

    await userEvent.click(targetRow);

    const textarea = await waitFor(() => {
      const node = document.querySelector<HTMLTextAreaElement>(
        'textarea[aria-label="この要素へのコメントを書く"]',
      );

      if (node?.tabIndex !== 0) {
        throw new Error("入力欄が有効になっていません");
      }

      return node;
    });

    await userEvent.type(textarea, "新しいコメントのテスト");
    const sendButton = document.querySelector<HTMLButtonElement>(
      'button[aria-label="コメントを送信する"]',
    );

    if (!sendButton) {
      throw new Error("送信ボタンが見つかりませんでした");
    }

    await userEvent.click(sendButton);

    await waitFor(
      async () => {
        const badges = document.querySelectorAll<HTMLButtonElement>("[data-comment-badge]");
        await expect(badges).toHaveLength(3);
      },
      { timeout: 3000 },
    );

    await waitFor(
      async () => {
        const islandButton = document.querySelector<HTMLButtonElement>(
          'button[aria-expanded="false"]',
        );
        await expect(islandButton?.textContent).toContain("3件");
      },
      { timeout: 3000 },
    );
  },
});
