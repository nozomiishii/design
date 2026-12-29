import typographyTokens from "@nozomiishii/design-tokens/typography.tokens.json";
import preview from "../../.storybook/preview";

type FontSizeKey = keyof typeof typographyTokens.fontSize;
type FontWeightKey = keyof typeof typographyTokens.fontWeight;

const sizeEntries = Object.entries(typographyTokens.fontSize) as [
  FontSizeKey,
  (typeof typographyTokens.fontSize)[FontSizeKey],
][];

const weightEntries = Object.entries(typographyTokens.fontWeight) as [
  FontWeightKey,
  (typeof typographyTokens.fontWeight)[FontWeightKey],
][];

const sizeClassNames: Record<FontSizeKey, string> = {
  "2xl": "text-2xl/2xl",
  "3xl": "text-3xl/3xl",
  "4xl": "text-4xl/4xl",
  "5xl": "text-5xl/5xl",
  base: "text-base/base",
  lg: "text-lg/lg",
  sm: "text-sm/sm",
  xl: "text-xl/xl",
  xs: "text-xs/xs",
};

const weightClassNames: Record<FontWeightKey, string> = {
  black: "text-lg/lg font-black",
  bold: "text-lg/lg font-bold",
  regular: "text-lg/lg font-regular",
};

const sampleText = "あいうえお 漢字の読みやすさ Abc 0123456789";

function TypographySpecimen() {
  return (
    <main className="flex flex-col gap-6 bg-background p-6 font-sans text-text">
      <header className="flex flex-col gap-1">
        <h1 className="text-2xl/2xl font-bold">Typography</h1>
        <p className="text-sm/sm">
          @nozomiishii/design-tokens のタイプスケールとフォント定義の確認用ストーリー。
        </p>
      </header>

      <div className="grid grid-cols-2 gap-6">
        <section aria-labelledby="typography-families" className="flex flex-col gap-2">
          <h2 className="text-lg/lg font-bold" id="typography-families">
            Font Family
          </h2>
          <div className="flex flex-col gap-2">
            <div className="flex flex-col gap-0.5">
              <h3 className="font-mono text-xs/xs">fontFamily.sans</h3>
              <p className="font-sans text-base/base">{sampleText}</p>
            </div>
            <div className="flex flex-col gap-0.5">
              <h3 className="font-mono text-xs/xs">fontFamily.mono</h3>
              <p className="font-mono text-base/base">{sampleText}</p>
            </div>
          </div>
        </section>

        <section aria-labelledby="typography-weights" className="flex flex-col gap-2">
          <h2 className="text-lg/lg font-bold" id="typography-weights">
            Font Weight
          </h2>
          <ul className="flex flex-col gap-1.5">
            {weightEntries.map(([key, token]) => (
              <li className="flex items-baseline gap-4" key={key}>
                <span className="w-28 shrink-0 font-mono text-xs/xs">
                  {key} ({token.$value})
                </span>
                <p className={weightClassNames[key]}>{sampleText}</p>
              </li>
            ))}
          </ul>
        </section>
      </div>

      <section aria-labelledby="typography-sizes" className="flex flex-col gap-2">
        <h2 className="text-lg/lg font-bold" id="typography-sizes">
          Font Size / Line Height
        </h2>
        <ul className="flex flex-col gap-2">
          {sizeEntries.map(([key, token]) => {
            const lineHeight = typographyTokens.lineHeight[key].$value;

            return (
              <li className="flex items-baseline gap-4" key={key}>
                <span className="w-36 shrink-0 font-mono text-xs/xs">
                  {key} ({token.$value.value}
                  {token.$value.unit} / {lineHeight.value}
                  {lineHeight.unit})
                </span>
                <p className={sizeClassNames[key]}>{sampleText}</p>
              </li>
            );
          })}
        </ul>
      </section>
    </main>
  );
}

const meta = preview.meta({
  component: TypographySpecimen,
  title: "Typography",
});

export default meta;

export const Default = meta.story({});
