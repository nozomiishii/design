import "@nozomiishii/config/storybook/vitest.setup";
import { afterEach } from "vitest";

// WebP / GIF はアニメーションにより VRT のスクリーンショット安定判定が
// タイムアウトし得るため、撮影直前の afterEach で先頭フレームの静止画へ差し替える。
// Vitest の afterEach は登録逆順（LIFO）で実行されるため、共有セットアップの
// toMatchScreenshot より前に完了する。
async function freezeImage(img: HTMLImageElement): Promise<void> {
  const src = img.currentSrc || img.src;

  if (!src || src.startsWith("data:image/png")) {
    return;
  }

  try {
    const response = await fetch(src);
    const blob = await response.blob();

    if (blob.type !== "image/webp" && blob.type !== "image/gif") {
      return;
    }

    const bitmap = await createImageBitmap(blob);

    try {
      const canvas = document.createElement("canvas");
      canvas.width = bitmap.width;
      canvas.height = bitmap.height;
      const ctx = canvas.getContext("2d");

      if (!ctx || !img.isConnected) {
        return;
      }

      ctx.drawImage(bitmap, 0, 0);
      img.src = canvas.toDataURL("image/png");
      await img.decode();
    } finally {
      bitmap.close();
    }
  } catch {
    // 差し替えに失敗した場合は元の画像を残す。
  }
}

afterEach(async () => {
  await Promise.all(Array.from(document.querySelectorAll("img"), freezeImage));
});
