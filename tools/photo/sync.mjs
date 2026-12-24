import { copyFile, mkdir } from "node:fs/promises";
import { fileURLToPath } from "node:url";

const source = new URL("./node_modules/onnxruntime-web/dist/", import.meta.url);
const target = new URL("../../stage-2/app/photo-assets/", import.meta.url);
await mkdir(target, { recursive: true });
for (const name of ["ort.wasm.min.mjs", "ort-wasm-simd-threaded.mjs", "ort-wasm-simd-threaded.wasm"]) {
  await copyFile(fileURLToPath(new URL(name, source)), fileURLToPath(new URL(name, target)));
}
