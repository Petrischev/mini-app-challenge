export async function preparePhoto(file, removeBackground = true) {
  if (!file.type.startsWith("image/")) throw new Error("Выберите изображение.");
  if (file.size > 20 * 1024 * 1024) throw new Error("Фото должно быть меньше 20 МБ.");
  const image = await createImageBitmap(file);
  const scale = Math.min(1, 1200 / Math.max(image.width, image.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(image.width * scale));
  canvas.height = Math.max(1, Math.round(image.height * scale));
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  ctx.drawImage(image, 0, 0, canvas.width, canvas.height);
  image.close();
  if (removeBackground) {
    const small = document.createElement("canvas");
    small.width = small.height = 320;
    const smallCtx = small.getContext("2d", { willReadFrequently: true });
    smallCtx.drawImage(canvas, 0, 0, 320, 320);
    const pixels = smallCtx.getImageData(0, 0, 320, 320).data;
    const input = new Float32Array(3 * 320 * 320);
    const mean = [0.485, 0.456, 0.406], std = [0.229, 0.224, 0.225];
    let max = 1;
    for (let i = 0; i < pixels.length; i++) if (i % 4 !== 3) max = Math.max(max, pixels[i]);
    for (let i = 0; i < 320 * 320; i++) {
      for (let c = 0; c < 3; c++) input[c * 320 * 320 + i] = (pixels[i * 4 + c] / max - mean[c]) / std[c];
    }
    const mask = await new Promise((resolve, reject) => {
      const worker = new Worker(new URL("./photo-worker.js", import.meta.url), { type: "module" });
      const timer = setTimeout(() => { worker.terminate(); reject(new Error("Обработка заняла слишком много времени.")); }, 120000);
      worker.onmessage = ({ data }) => {
        clearTimeout(timer); worker.terminate();
        data.error ? reject(new Error("Не удалось удалить фон.")) : resolve(data.mask);
      };
      worker.onerror = () => { clearTimeout(timer); worker.terminate(); reject(new Error("Не удалось запустить обработку.")); };
      worker.postMessage(input, [input.buffer]);
    });
    let low = 1, high = 0;
    for (const value of mask) { low = Math.min(low, value); high = Math.max(high, value); }
    const matte = smallCtx.createImageData(320, 320);
    for (let i = 0; i < mask.length; i++) {
      const alpha = Math.max(0, Math.min(1, (mask[i] - low) / Math.max(high - low, 0.00001)));
      matte.data.set([255, 255, 255, Math.round(alpha * 255)], i * 4);
    }
    smallCtx.putImageData(matte, 0, 0);
    ctx.globalCompositeOperation = "destination-in";
    ctx.drawImage(small, 0, 0, canvas.width, canvas.height);
    ctx.globalCompositeOperation = "source-over";
  }
  return canvas.toDataURL("image/webp", 0.88);
}
