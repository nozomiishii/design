import { IridescentSurface } from ".";
import preview from "../../.storybook/preview";

function ShaderShowcase({ animated }: { animated: boolean }) {
  return (
    <main className="flex flex-col gap-6 bg-background p-6 text-text">
      <section className="flex flex-col gap-2">
        <p className="text-sm/sm font-bold">IridescentSurface</p>
        <div className="relative h-40 w-80 overflow-hidden rounded-2xl">
          <IridescentSurface animated={animated} />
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
