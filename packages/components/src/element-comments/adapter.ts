/**
`addComment` に渡す入力。
*/
export interface AddElementCommentInput {
  buildId: string;
  fp: string;
  replica: string;
  targetId: string;
  text: string;
  version: string;
}

/**
保存済みコメント 1 件。
*/
export interface ElementComment {
  buildId: string;
  createdAt: string;
  fp: string;
  id: number;
  replica: string;
  resolved: boolean;
  targetId: string;
  text: string;
  version: string;
}

/**
要素コメントの保存先インターフェース。ホスト側が実装して `ElementCommentsProvider` へ渡す。
*/
export interface ElementCommentsAdapter {
  addComment: (input: AddElementCommentInput) => Promise<{ comment: ElementComment }>;
  listComments: () => Promise<{ comments: ElementComment[] }>;
  setCommentResolved: (input: {
    id: number;
    resolved: boolean;
  }) => Promise<{ comment: ElementComment }>;
}
