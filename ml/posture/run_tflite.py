"""Run one TFLite model on raw input bytes from stdin.

argv[1]: model path. stdout: JSON with base64 float32 outputs and tensor metadata,
in the shape `react-native-fast-tflite` exposes, for packages/inference/scripts/verifyRealModels.ts.
"""

import base64
import json
import sys

import numpy as np
from ai_edge_litert.interpreter import Interpreter

interpreter = Interpreter(model_path=sys.argv[1])
interpreter.allocate_tensors()
(inp,) = interpreter.get_input_details()
data = np.frombuffer(sys.stdin.buffer.read(), dtype=inp["dtype"]).reshape(inp["shape"])
interpreter.set_tensor(inp["index"], data)
interpreter.invoke()

outputs = [
    base64.b64encode(interpreter.get_tensor(o["index"]).astype(np.float32).tobytes()).decode()
    for o in interpreter.get_output_details()
]
meta = {
    "inputs": [
        {"name": d["name"], "shape": d["shape"].tolist(), "dataType": d["dtype"].__name__}
        for d in interpreter.get_input_details()
    ],
    "outputs": [
        {"name": d["name"], "shape": d["shape"].tolist()} for d in interpreter.get_output_details()
    ],
}
print(json.dumps({"outputs": outputs, "meta": meta}))
