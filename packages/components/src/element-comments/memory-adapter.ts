import type { AddElementCommentInput, ElementComment, ElementCommentsAdapter } from "./adapter";

/**
Storybook やテスト向けのメモリ内アダプターを作成する。
*/
export function createMemoryElementCommentsAdapter(
  initialComments: ElementComment[] = [],
): ElementCommentsAdapter {
  let comments = [...initialComments];
  let nextId = 1;

  for (const comment of initialComments) {
    nextId = Math.max(nextId, comment.id + 1);
  }

  return {
    addComment: (input: AddElementCommentInput) => {
      const comment: ElementComment = {
        buildId: input.buildId,
        createdAt: new Date().toISOString(),
        fp: input.fp,
        id: nextId,
        replica: input.replica,
        resolved: false,
        targetId: input.targetId,
        text: input.text,
        version: input.version,
      };
      nextId += 1;
      comments = [...comments, comment];

      return Promise.resolve({ comment });
    },

    listComments: () =>
      Promise.resolve({
        comments: comments.toSorted((a, b) => a.id - b.id),
      }),

    setCommentResolved: (input: { id: number; resolved: boolean }) => {
      const target = comments.find((comment) => comment.id === input.id);

      if (!target) {
        return Promise.reject(new Error("setCommentResolved: comment not found"));
      }

      const updated = { ...target, resolved: input.resolved };
      comments = comments.map((comment) => (comment.id === input.id ? updated : comment));

      return Promise.resolve({ comment: updated });
    },
  };
}
