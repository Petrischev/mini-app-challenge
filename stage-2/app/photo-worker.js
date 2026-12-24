import * as ort from "./photo-assets/ort.wasm.min.mjs";

ort.env.wasm.numThreads = 1;
ort.env.wasm.wasmPaths = new URL("./photo-assets/", import.meta.url).href;

self.onmessage = async ({ data }) => {
  try {
    const session = await ort.InferenceSession.create(
      new URL("./photo-assets/u2netp.onnx", import.meta.url).href,
      { executionProviders: ["wasm"] }
    );
    const input = new ort.Tensor("float32", data, [1, 3, 320, 320]);
    const result = await session.run({ [session.inputNames[0]]: input });
    const mask = Float32Array.from(result[session.outputNames[0]].data);
    await session.release();
    self.postMessage({ mask }, [mask.buffer]);
  } catch (error) {
    self.postMessage({ error: String(error.message || error) });
  }
};
