import preview from "../.storybook/preview";

const SIZES = [
  "text-xs/xs",
  "text-sm/sm",
  "text-base/base",
  "text-lg/lg",
  "text-xl/xl",
  "text-2xl/2xl",
  "text-3xl/3xl",
  "text-4xl/4xl",
  "text-5xl/5xl",
] as const;

const WEIGHTS = ["font-regular", "font-bold", "font-black"] as const;

const SAMPLE = "あいうえお 漢字の読みやすさ Abc 0123456789";

function TypographyScale() {
  return (
    <main className="flex flex-col gap-3 bg-background p-6 font-sans text-text">
      {SIZES.map((size) => (
        <p className={size} key={size}>
          {size} — {SAMPLE}
        </p>
      ))}
      <p className="font-mono text-base/base">font-mono — {SAMPLE}</p>
      <div className="flex gap-4 text-lg/lg">
        {WEIGHTS.map((weight) => (
          <span className={weight} key={weight}>
            {weight}
          </span>
        ))}
      </div>
    </main>
  );
}

const meta = preview.meta({
  component: TypographyScale,
  title: "Foundations/Typography",
});

export default meta;

export const Typography = meta.story({});
