export type { AddElementCommentInput, ElementComment, ElementCommentsAdapter } from "./adapter";

export { CommentAnchorBadges, type CommentAnchorBadgesProps } from "./comment-anchor-badges";

export { CommentContextMenu } from "./comment-context-menu";

export { CommentIsland, type CommentIslandProps } from "./comment-island";

export {
  CommentUnitCard,
  type ContextMenuAnchor,
  type ContextMenuRequest,
  DateDividedCommentList,
} from "./comment-list-item";

export { dateKeyOf, formatDateDivider, formatTimeOnly } from "./date-format";

export {
  cleanElementClone,
  createTargetSelector,
  fingerprintFromReplica,
  fingerprintOf,
  isCommentUiElement,
  resolveCommentAnchors,
  resolveTargetElement,
  serializeReplicaHtml,
} from "./dom-anchor";

export { createMemoryElementCommentsAdapter } from "./memory-adapter";

export { ReplicaPreview } from "./replica-preview";

export {
  type CommentAnchorBadge,
  useCommentAnchors,
  type UseCommentAnchorsOptions,
  type UseCommentAnchorsResult,
} from "./use-comment-anchors";
