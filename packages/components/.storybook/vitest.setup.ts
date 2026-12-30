import "@nozomiishii/config/storybook/vitest.setup";

// VRT のスクリーンショット (toMatchScreenshot) は、ページが安定するまで
// 撮影を繰り返し、連続する2枚の一致で安定とみなす。無限ループする
// アニメーション画像 (アニメーション WebP / GIF) があると永遠に安定
// せず撮影が失敗するため、テスト実行中だけ画像を先頭フレームの静止画
// に差し替えて撮影を安定させる。Playwright の animations: "disabled"
// や prefers-reduced-motion では画像アニメーションは止まらない
// (実測済み) ため、画像単位で止める。
//
// このファイルは Vitest の setupFiles からのみ読み込まれ、Storybook
// の通常表示・ビルドには含まれないため、実画面のアニメーション再生
// には影響しない。

const frozenImages = new WeakSet<HTMLImageElement>();

async function freezeAnimatedImage(img: HTMLImageElement): Promise<void> {
  const src = img.currentSrc || img.src;

  if (!src || src.startsWith("data:") || src.startsWith("blob:")) {
    return;
  }

  try {
    const response = await fetch(src);
    const blob = await response.blob();

    if (blob.type !== "image/webp" && blob.type !== "image/gif") {
      return;
    }

    // createImageBitmap はアニメーション画像の先頭フレームを返すため、
    // それを描いた静止画に差し替えるとアニメーションが止まる。
    const bitmap = await createImageBitmap(blob);
    const canvas = document.createElement("canvas");

    canvas.width = bitmap.width;
    canvas.height = bitmap.height;
    canvas.getContext("2d")?.drawImage(bitmap, 0, 0);
    bitmap.close();
    img.src = canvas.toDataURL("image/png");
  } catch {
    // 差し替えに失敗した場合は元の画像のままにする。撮影は従来どおり、
    // 安定しなければ失敗として検出される。
  }
}

function freezeImage(img: HTMLImageElement): void {
  if (frozenImages.has(img)) {
    return;
  }
  frozenImages.add(img);
  void freezeAnimatedImage(img);
}

function scanForImages(root: ParentNode): void {
  for (const img of root.querySelectorAll("img")) {
    freezeImage(img);
  }
}

scanForImages(document);
new MutationObserver((mutations) => {
  for (const mutation of mutations) {
    for (const node of mutation.addedNodes) {
      if (node instanceof HTMLImageElement) {
        freezeImage(node);
      } else if (node instanceof Element) {
        scanForImages(node);
      }
    }
  }
}).observe(document.documentElement, { childList: true, subtree: true });
