/** Shape of the tensor metadata exposed by `react-native-fast-tflite` models. */
export interface TensorInfo {
  name: string;
  shape: readonly number[];
  dataType?: string;
}

/** The subset of a `react-native-fast-tflite` `TfliteModel` the pipeline uses. */
export interface TensorModel {
  readonly inputs: readonly TensorInfo[];
  readonly outputs: readonly TensorInfo[];
  run(input: ArrayBuffer[]): Promise<ArrayBuffer[]>;
}

export function elementCount(shape: readonly number[]): number {
  let count = 1;
  for (const dim of shape) count *= Math.max(1, dim);
  return count;
}

export function findTensor(tensors: readonly TensorInfo[], pattern: RegExp): number {
  return tensors.findIndex((t) => pattern.test(t.name));
}

/** Exact `ArrayBuffer` for a typed view, so a model never reads bytes outside it. */
export function exactBuffer(view: ArrayBufferView): ArrayBuffer {
  const { buffer, byteOffset, byteLength } = view;
  if (byteOffset === 0 && byteLength === buffer.byteLength && buffer instanceof ArrayBuffer) {
    return buffer;
  }
  const copy = new Uint8Array(byteLength);
  copy.set(new Uint8Array(buffer, byteOffset, byteLength));
  return copy.buffer;
}
