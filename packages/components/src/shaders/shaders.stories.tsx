import { IridescentBorder, IridescentFill, IridescentFrame, IridescentSurface } from ".";
import preview from "../../.storybook/preview";

function ShaderShowcase({ animated }: { animated: boolean }) {
  return (
    <main className="flex flex-col gap-6 bg-background p-6 text-text">
      <section className="flex flex-col gap-2">
        <p className="text-sm/sm font-bold">IridescentSurface</p>
        <div className="relative h-24 w-64 overflow-hidden rounded-2xl">
          <IridescentSurface animated={animated} />
        </div>
      </section>

      <section className="flex flex-col gap-2">
        <p className="text-sm/sm font-bold">IridescentFill</p>
        <div className="flex items-center gap-4">
          <div className="relative size-12 overflow-hidden rounded-full">
            <IridescentFill animated={animated} />
          </div>
          <div className="relative size-12 overflow-hidden rounded-full">
            <IridescentFill animated={animated} dimmed />
          </div>
        </div>
      </section>

      <section className="flex flex-col gap-2">
        <p className="text-sm/sm font-bold">IridescentBorder</p>
        <div className="flex flex-wrap items-center gap-4">
          <div className="relative flex h-11 w-56 items-center rounded-full bg-background px-4 text-sm/sm">
            <IridescentBorder animated={animated} />
            <span className="relative">Pill border</span>
          </div>
          <div className="relative flex h-20 w-56 items-center rounded-3xl bg-background px-4 text-sm/sm">
            <IridescentBorder animated={animated} radiusPx={24} />
            <span className="relative">Rounded border (24px)</span>
          </div>
        </div>
      </section>

      <section className="flex flex-col gap-2">
        <p className="text-sm/sm font-bold">IridescentFrame</p>
        <div className="relative h-56 w-80 overflow-hidden rounded-3xl bg-background ring-1 ring-text/15">
          <IridescentFrame animated={animated} />
        </div>
      </section>
    </main>
  );
}

const meta = preview.meta({
  args: {
    animated: false,
  },
  component: ShaderShowcase,
  title: "Shaders",
});

export default meta;

export const Shaders = meta.story({});
