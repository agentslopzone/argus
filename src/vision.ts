import {
  FaceLandmarker as Face,
  HandLandmarker as Hand,
  FilesetResolver,
} from "@mediapipe/tasks-vision";
let face: Face, hand: Hand;
async function start() {
  self.postMessage({ progress: "LOADING MODELS" });
  async function get(name: string) {
    const r = await fetch("/models/" + name + "_landmarker.task");
    if (!r.ok) throw Error(name + " model " + r.status);
    return new Uint8Array(await r.arrayBuffer());
  }
  const [files, faceData, handData] = await Promise.all([
    FilesetResolver.forVisionTasks("/wasm"),
    get("face"),
    get("hand"),
  ]);
  self.postMessage({ progress: "STARTING VISION" });

  face = await Face.createFromOptions(files, {
    baseOptions: { modelAssetBuffer: faceData },
    runningMode: "IMAGE",
    numFaces: 1,
    minFaceDetectionConfidence: 0.42,
  });
  hand = await Hand.createFromOptions(files, {
    baseOptions: { modelAssetBuffer: handData },
    runningMode: "IMAGE",
    numHands: 2,
    minHandDetectionConfidence: 0.42,
  });
  self.postMessage({
    ready: true,
    edges: {
      mesh: Face.FACE_LANDMARKS_TESSELATION,
      eyes: [...Face.FACE_LANDMARKS_LEFT_EYE, ...Face.FACE_LANDMARKS_RIGHT_EYE],
      mouth: Face.FACE_LANDMARKS_LIPS,
      hands: Hand.HAND_CONNECTIONS,
    },
  });
}
self.onmessage = ({ data: { image, id, time } }) => {
  try {
    const f = face.detect(image).faceLandmarks[0] || [],
      h = hand.detect(image).landmarks;
    self.postMessage({ f, h, id, time });
  } catch (err) {
    self.postMessage({ error: String(err) });
  } finally {
    image.close();
  }
};
start().catch((e) => self.postMessage({ error: String(e) }));
