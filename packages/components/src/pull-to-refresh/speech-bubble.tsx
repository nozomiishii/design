import type { ReactNode } from "react";
import { tv, type VariantProps } from "tailwind-variants";

const speechBubble = tv({
  defaultVariants: {
    shadow: "md",
    tail: "left",
  },
  slots: {
    base: "relative inline-block rounded-lg border-2 border-current bg-background px-3 py-1.5 text-sm/sm font-black text-text",
    tail: "absolute rotate-45 border-inherit bg-inherit",
  },
  variants: {
    shadow: {
      md: { base: "shadow-[3px_3px_0_currentColor]" },
      none: { base: "shadow-none" },
      sm: { base: "shadow-[2px_2px_0_currentColor]" },
    },
    tail: {
      left: { tail: "top-1/2 left-[-7px] size-3 -translate-y-1/2 border-b-2 border-l-2" },
      top: { tail: "-top-2 right-[17px] size-3.5 border-t-2 border-l-2" },
    },
  },
});

export interface SpeechBubbleProps extends VariantProps<typeof speechBubble> {
  children: ReactNode;
  className?: string | undefined;
}

export function SpeechBubble({ children, className, shadow, tail }: SpeechBubbleProps) {
  const styles = speechBubble({ shadow, tail });

  return (
    <span className={styles.base({ className })}>
      <span aria-hidden="true" className={styles.tail()} />
      <span className="relative">{children}</span>
    </span>
  );
}
