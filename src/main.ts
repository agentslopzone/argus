import { audio, eye } from "./math.mjs";
const $ = (s: string) => document.getElementById(s)!,
  v = $("v") as HTMLVideoElement,
  seek = $("seek") as HTMLInputElement;
const canvas = (s: string) => $(s) as HTMLCanvasElement,
  layer = canvas("layer"),
  ctx = layer.getContext("2d")!;
const write = (k: string, s: string) => ($(k).textContent = s);
const green = "#74ffcf",
  gold = "#ffc670",
  pink = "#ff8da7",
  blue = "#6dd9ff";
type Pt = { x: number; y: number; z?: number };
type Edge = { start: number; end: number };
type Sample = {
  t: number;
  u: number | null;
  y: number | null;
  lip: number | null;
  x: number | null;
  hy: number | null;
  hz: number | null;
  db: number | null;
};
let visible = true,
  ready = false,
  busy = false,
  id = 0,
  stamp = -1,
  edges: Record<string, Edge[]>,
  face: Pt[] = [],
  hands: Pt[][] = [],
  log: Sample[] = [];
let soundSample: { hz: number | null; db: number | null } = {
  hz: null,
  db: null,
};
let source = "",
  currentTime = -1,
  step = 1 / 30,
  failed = false;
const modes = new Set(["mesh", "eyes", "mouth", "hands"]);
const worker = new Worker("/vision.js");
worker.onerror = () => fail();
function fail() {
  failed = true;
  busy = false;
  write("state", "TRACKER UNAVAILABLE");
  write(
    "notice",
    "Vision model failed. Reload in current Chrome with WebAssembly enabled.",
  );
}
worker.onmessage = ({ data }) => {
  if (data.progress) return write("state", data.progress);
  if (data.error) {
    console.error(data.error);
    return fail();
  }
  if (data.ready) {
    ready = true;
    edges = data.edges;
    sample();
    return;
  }
  busy = false;
  if (data.id !== id || Math.abs(data.time - v.currentTime) > 0.38) {
    sample();
    return;
  }
  face = data.f;
  hands = data.h;
  currentTime = data.time;
  show();
};
const rgb = document.createElement("canvas"),
  rc = rgb.getContext("2d", { willReadFrequently: true })!;
let segmentStart = 0;
let prev: ImageData | undefined, diff: ImageData | undefined;
function motion() {
  if (!modes.has("motion")) return;
  rgb.width = 160;
  rgb.height = 90;
  rc.drawImage(v, 0, 0, 160, 90);
  const now = rc.getImageData(0, 0, 160, 90);
  diff = rc.createImageData(160, 90);
  if (prev)
    for (let i = 0; i < now.data.length; i += 4) {
      const d = Math.abs(now.data[i + 1] - prev.data[i + 1]);
      if (d > 14) diff.data.set([99, 255, 215, Math.min(190, d * 3)], i);
    }
  prev = now;
}
async function sample() {
  if (
    failed ||
    !ready ||
    busy ||
    v.seeking ||
    v.readyState < 2 ||
    v.currentTime === stamp
  )
    return;
  stamp = v.currentTime;
  busy = true;
  const key = id,
    t = stamp;
  try {
    soundSample = meter();
    motion();
    const w = Math.min(v.videoWidth, 820),
      image = await createImageBitmap(v, {
        resizeWidth: w,
        resizeHeight: Math.round((w * v.videoHeight) / v.videoWidth),
      });
    worker.postMessage({ image, id: key, time: t }, [image]);
  } catch {
    busy = false;
    stamp = -1;
  }
}
const pt = (p: Pt) => ({ x: p.x * layer.width, y: p.y * layer.height });
const len = (a: Pt, b: Pt) => Math.hypot(a.x - b.x, a.y - b.y);
function connect(arr: Pt[], name: string, col: string, width: number) {
  ctx.strokeStyle = col;
  ctx.lineWidth = width;
  ctx.beginPath();
  for (const { start, end } of edges[name]) {
    const a = pt(arr[start]),
      b = pt(arr[end]);
    ctx.moveTo(a.x, a.y);
    ctx.lineTo(b.x, b.y);
  }
  ctx.stroke();
}
function dot(p: Pt, r: number, col: string, fill = false) {
  ctx.beginPath();
  ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
  ctx.strokeStyle = ctx.fillStyle = col;
  ctx.lineWidth = 2;
  if (fill) ctx.fill();
  else ctx.stroke();
}
function draw() {
  const w = layer.width,
    h = layer.height,
    k = w / 1280;
  ctx.clearRect(0, 0, w, h);
  if (!visible) return;
  if (diff && modes.has("motion")) {
    rc.putImageData(diff, 0, 0);
    ctx.drawImage(rgb, 0, 0, w, h);
  }
  if (face.length) {
    if (modes.has("mesh")) {
      connect(face, "mesh", "#7bffdb51", 0.85 * k);
      const pts = face.map(pt),
        xx = pts.map((p) => p.x),
        yy = pts.map((p) => p.y);
      const l = Math.min(...xx) - 14 * k,
        r = Math.max(...xx) + 14 * k,
        u = Math.min(...yy) - 14 * k,
        b = Math.max(...yy) + 14 * k;
      ctx.strokeStyle = green;
      ctx.lineWidth = 2 * k;
      for (const x of [l, r])
        for (const y of [u, b]) {
          ctx.beginPath();
          ctx.moveTo(x + (x === l ? 1 : -1) * 25 * k, y);
          ctx.lineTo(x, y);
          ctx.lineTo(x, y + (y === u ? 1 : -1) * 25 * k);
          ctx.stroke();
        }
    }
    if (modes.has("eyes")) {
      connect(face, "eyes", blue, 1.5 * k);
      for (const i of [468, 473])
        if (face[i]) {
          const p = pt(face[i]);
          dot(p, len(p, pt(face[i + 1])), blue);
          dot(p, 2 * k, "white", true);
        }
    }
    if (modes.has("mouth")) connect(face, "mouth", pink, 1.6 * k);
  }
  if (modes.has("hands") && hands.length === 1) {
    let p = pt(hands[0][8]);
    ctx.lineWidth = 3 * k;
    for (let j = log.length - 1; j >= segmentStart; j--) {
      const { t, x, hy } = log[j],
        age = currentTime - t;
      if (
        age < 0 ||
        age > 0.45 ||
        x === null ||
        hy === null ||
        len(p, { x, y: hy }) > 0.14 * w
      )
        break;
      ctx.strokeStyle = "rgba(255,195,104," + (0.9 - age * 1.9) + ")";
      ctx.beginPath();
      ctx.moveTo(p.x, p.y);
      ctx.lineTo(x, hy);
      ctx.stroke();
      p = { x, y: hy };
    }
  }
  if (modes.has("hands"))
    for (const hand of hands) {
      connect(hand, "hands", gold, 2.4 * k);
      hand.forEach((p, i) => {
        dot(pt(p), 4.3 * k, gold, true);
        if (i === 8) dot(pt(p), 10 * k, gold);
      });
    }
}
function crop(name: string, p: Pt | undefined, width: number, color: string) {
  const c = canvas(name),
    g = c.getContext("2d")!,
    w = c.width,
    h = c.height;
  g.fillStyle = "#080e15";
  g.fillRect(0, 0, w, h);
  if (!p || !width) {
    g.fillStyle = "#94a4b7";
    g.font = "16px monospace";
    g.fillText("NO TRACK", 12, h / 2);
    return;
  }
  const a = width * v.videoWidth,
    b = (a * h) / w;
  g.drawImage(
    v,
    p.x * v.videoWidth - a / 2,
    p.y * v.videoHeight - b / 2,
    a,
    b,
    0,
    0,
    w,
    h,
  );
  g.strokeStyle = color;
  g.lineWidth = 2;
  g.beginPath();
  g.arc(w / 2, h / 2, 10, 0, Math.PI * 2);
  g.stroke();
}
function spark(name: string, key: keyof Sample, col: string, max: number) {
  const c = canvas(name),
    g = c.getContext("2d")!,
    w = c.width,
    h = c.height;
  g.clearRect(0, 0, w, h);
  g.beginPath();
  g.strokeStyle = col;
  g.lineWidth = 2.5;
  let last = -100;
  for (const row of log.slice(Math.max(segmentStart, log.length - 100))) {
    const n = row[key];
    if (n === null) {
      last = -100;
      continue;
    }
    const x = w * (1 - (currentTime - row.t) / 5),
      y = h - 4 - (n / max) * (h - 8);
    if (row.t - last > 0.4 || row.t <= last) g.moveTo(x, y);
    else g.lineTo(x, y);
    last = row.t;
  }
  g.stroke();
}
let ac: AudioContext,
  ana: AnalyserNode,
  vol: GainNode,
  buf: Float32Array<ArrayBuffer>,
  stream: MediaStreamAudioDestinationNode;
function sound() {
  if (!ac) {
    ac = new AudioContext();
    ana = ac.createAnalyser();
    ana.fftSize = 4096;
    buf = new Float32Array(4096);
    vol = ac.createGain();
    stream = ac.createMediaStreamDestination();
    ac.createMediaElementSource(v).connect(ana);
    ana.connect(vol).connect(ac.destination);
    ana.connect(stream);
    v.muted = false;
  }
  vol.gain.value = muted ? 0 : 1;
  ac.resume();
}
let muted = true;
function meter() {
  const c = canvas("signal"),
    g = c.getContext("2d")!;
  g.clearRect(0, 0, c.width, c.height);
  let hz = null,
    db = null;
  if (ana && !v.paused) {
    ana.getFloatTimeDomainData(buf);
    const [r, f] = audio(buf, ac.sampleRate);
    hz = f;
    db = r ? Math.round(20 * Math.log10(r)) : null;
    g.fillStyle = blue;
    for (let i = 0; i < 124; i++) {
      let peak = 0;
      for (let j = 0; j < 32; j++)
        peak = Math.max(peak, Math.abs(buf[i * 32 + j]));
      const h = Math.min(34, peak * 155);
      g.fillRect(i * 5, 34 - h, 3, 2 * h);
    }
  }
  write(
    "audioState",
    v.paused ? "PAUSED" : db === null ? "NO SIGNAL" : "LIVE RMS",
  );
  write("level", db === null ? "—" : db + " dBFS");
  write("pitch", hz ? hz + " Hz" : "—");
  return { hz, db };
}
function show() {
  draw();
  const f = face,
    m = hands[0],
    a = f[468],
    b = f[473];
  const ok =
    a && len(pt(f[159]), pt(f[145])) > len(pt(f[33]), pt(f[133])) * 0.1;
  const iris = ok ? eye(pt(f[33]), pt(f[133]), pt(a)) : null;
  const lip =
    f.length && len(pt(f[61]), pt(f[291])) > 4
      ? len(pt(f[13]), pt(f[14])) / len(pt(f[61]), pt(f[291]))
      : null;
  const t = m ? pt(m[8]) : null;
  crop("eyeL", a, f.length ? Math.abs(f[33].x - f[133].x) * 1.65 : 0, blue);
  crop("eyeR", b, f.length ? Math.abs(f[263].x - f[362].x) * 1.65 : 0, blue);
  crop("lip", f[13], f.length ? Math.abs(f[61].x - f[291].x) * 1.6 : 0, pink);
  crop("hand", m?.[8], 0.18, gold);
  write("iris", iris ? iris[0].toFixed(2) : "—");
  write("vert", iris ? iris[1].toFixed(2) : "—");
  write("gap", lip == null ? "—" : (lip * 100).toFixed(1) + "%");
  write("count", hands.length + " FOUND");
  write("tip", t ? Math.round(t.x) + " / " + Math.round(t.y) : "—");
  write(
    "state",
    f.length || m
      ? "● TRACKING  /  " +
          (f.length ? "1 FACE" : "0 FACES") +
          " · " +
          hands.length +
          " HAND" +
          (hands.length === 1 ? "" : "S")
      : "NO LANDMARKS",
  );
  const row = {
    t: currentTime,
    u: iris?.[0] ?? null,
    y: iris?.[1] ?? null,
    lip,
    x: t?.x ?? null,
    hy: t?.y ?? null,
    ...soundSample,
  };
  log.push(row);
  if (log.length > 50000) {
    log.shift();
    segmentStart = Math.max(0, segmentStart - 1);
  }
  spark("irisGraph", "u", blue, 1);
  spark("lipGraph", "lip", pink, 0.7);
  spark("handGraph", "x", gold, layer.width);
}
const clock = (t: number) =>
  String(Math.floor(t / 60)).padStart(2, "0") +
  ":" +
  (t % 60).toFixed(3).padStart(6, "0");
function update() {
  write("stamp", clock(v.currentTime));
  write(
    "time",
    clock(v.currentTime) + " / " + clock(v.duration || 0).slice(0, 5),
  );
  seek.value = String(v.currentTime / (v.duration || 1));
}
let thumb: HTMLVideoElement | undefined;
function thumbnails() {
  const c = canvas("strip"),
    g = c.getContext("2d")!,
    key = id;
  g.clearRect(0, 0, c.width, c.height);
  thumb?.removeAttribute("src");
  thumb?.load();
  const d = (thumb = document.createElement("video"));
  d.muted = true;
  d.preload = "auto";
  let i = 0;
  d.onloadedmetadata = () => {
    d.currentTime = 0.02 * d.duration;
  };
  d.onseeked = () => {
    if (key !== id) return;
    const h = d.videoHeight,
      w = d.videoWidth,
      s = Math.min(w, h * 1.72);
    g.drawImage(d, (w - s) / 2, 0, s, h, i * 90, 0, 88, 52);
    if (++i < 16) d.currentTime = ((i + 0.3) / 16) * d.duration;
    else {
      d.removeAttribute("src");
      d.load();
    }
  };
  d.src = source;
}
function load(file?: File) {
  if (rec?.state === "recording") rec.stop();
  v.pause();
  id++;
  segmentStart = 0;
  log = [];
  hands = [];
  face = [];
  prev = diff = undefined;
  stamp = -1;
  currentTime = -1;
  if (source.startsWith("blob:")) URL.revokeObjectURL(source);
  source = file ? URL.createObjectURL(file) : "/studio.mp4";
  write("name", file?.name || "Studio calibration");
  write(
    "notice",
    file
      ? "Local file · Approximate visual measurements"
      : "Synthetic portrait · Camera movement + test tones",
  );
  write("state", failed ? "TRACKER UNAVAILABLE" : "INITIALIZING");
  layer.width = 1;
  v.src = source;
  v.load();
  for (const n of [
    "hand",
    "eyeL",
    "eyeR",
    "lip",
    "handGraph",
    "irisGraph",
    "lipGraph",
    "signal",
  ])
    canvas(n).width = canvas(n).width;
  for (const n of ["iris", "vert", "tip", "gap", "count", "pitch", "level"])
    write(n, "—");
}
v.onloadedmetadata = () => {
  layer.width = v.videoWidth;
  layer.height = v.videoHeight;
  step = source.startsWith("blob:") ? 1 / 30 : 1 / 24;
  write(
    "meta",
    v.videoWidth +
      " × " +
      v.videoHeight +
      "  /  " +
      clock(v.duration).slice(0, 5),
  );
  for (const s of ["next", "prev"])
    $(s).title = (s === "next" ? "+" : "−") + Math.round(step * 1000) + " ms";
  v.playbackRate = Number(($("rate") as HTMLSelectElement).value);
  update();
  thumbnails();
};
v.onloadeddata = () => {
  stamp = -1;
  sample();
};
v.onerror = () => {
  write("notice", "Can’t play this format. Try an H.264 MP4.");
  write("state", "DECODE ERROR");
};
v.onseeking = () => {
  id++;
  segmentStart = log.length;
  stamp = -1;
  currentTime = -1;
  face = [];
  hands = [];
  prev = diff = undefined;
  ctx.clearRect(0, 0, layer.width, layer.height);
};
v.onseeked = () => {
  update();
  sample();
};
v.onpause = () => {
  write("play", "▶");
  stamp = -1;
  meter();
  sample();
  if (rec?.state === "recording") rec.stop();
};
v.onplay = () => {
  write("play", "Ⅱ");
};
function tick() {
  if (!v.paused) {
    update();
    if (!ready) meter();
    sample();
    if (v.currentTime - currentTime > 0.42)
      ctx.clearRect(0, 0, layer.width, layer.height);
  }
  requestAnimationFrame(tick);
}
function play() {
  if (v.paused) {
    sound();
    v.play().catch(() =>
      write("notice", "Cannot start playback. Check the file format."),
    );
  } else v.pause();
}
$("play").onclick = $("frame").onclick = play;
$("mute").onclick = () => {
  muted = !muted;
  sound();
  write("mute", muted ? "Unmute" : "Mute");
};
$("prev").onclick = () => {
  v.pause();
  v.currentTime = Math.max(0, v.currentTime - step);
};
$("next").onclick = () => {
  v.pause();
  v.currentTime = Math.min(v.duration, v.currentTime + step);
};
seek.oninput = () => {
  if (v.duration) v.currentTime = +seek.value * v.duration;
};
$("rate").onchange = () =>
  (v.playbackRate = +($("rate") as HTMLSelectElement).value);
$("raw").onclick = () => {
  visible = !visible;
  write("raw", visible ? "Original" : "Show overlay");
  draw();
};
$("expand").onclick = () =>
  document.fullscreenElement
    ? document.exitFullscreen()
    : $("viewer").requestFullscreen();
document.querySelectorAll<HTMLButtonElement>("[data-mode]").forEach(
  (btn) =>
    (btn.onclick = () => {
      const key = btn.dataset.mode!;
      if (modes.has(key)) modes.delete(key);
      else modes.add(key);
      btn.setAttribute("aria-pressed", String(modes.has(key)));
      visible = true;
      write("raw", "Original");
      draw();
    }),
);
const file = $("file") as HTMLInputElement;
$("open").onclick = () => file.click();
file.onchange = () => {
  if (file.files?.[0]) load(file.files[0]);
  file.value = "";
};
$("sample").onclick = () => load();
window.ondragover = (e) => {
  e.preventDefault();
  $("drop").style.display = "grid";
};
window.ondragleave = () => ($("drop").style.display = "none");
window.ondrop = (e) => {
  e.preventDefault();
  $("drop").style.display = "none";
  if (e.dataTransfer?.files[0]) load(e.dataTransfer.files[0]);
};
const modal = $("modal") as HTMLDialogElement;
function dialog(html: string) {
  $("content").innerHTML = html;
  modal.showModal();
}
$("close").onclick = () => modal.close();
$("guide").onclick = () =>
  dialog(
    `<h2>Review a clip</h2><p>Open a local video or drop it here. The sample is a generated still with a moving camera and test tones. Press play to collect measurements.</p><p><b>Space</b> play · <b>← →</b> step 33 ms (42 ms on sample) · <b>O</b> clean view. Motion highlights changes between processed images, including camera motion.</p><p>Iris X/Y measure position relative to the corners of the eye on screen left. Lip aperture is the inner gap divided by mouth width. Index tip shows the first detected hand in video pixels. Hands can switch. Pitch estimates periodic sound, including music.</p><p>Tracking is sampled and may lag or fail. Graphs show recent samples. These measurements do not identify people, infer intent or establish gaze targets. Use footage you have permission to process.</p><a href="https://github.com/agentslopzone/argus">Source & limitations ↗</a>`,
  );
window.onkeydown = (e) => {
  if (
    modal.open ||
    ["INPUT", "SELECT"].includes((e.target as HTMLElement).tagName)
  )
    return;
  const target = (
    {
      Space: "play",
      ArrowLeft: "prev",
      ArrowRight: "next",
      KeyO: "raw",
    } as Record<string, string>
  )[e.code];
  if (target) {
    e.preventDefault();
    $(target).click();
  }
};
function save(blob: Blob, name: string) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = "argus-" + name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 60000);
}
const output = document.createElement("canvas"),
  out = output.getContext("2d")!;
function composite() {
  if (output.width !== layer.width || output.height !== layer.height) {
    output.width = layer.width;
    output.height = layer.height;
  }
  out.drawImage(v, 0, 0);
  out.drawImage(layer, 0, 0);
}
let rec: MediaRecorder | undefined;
function record() {
  if (v.ended) v.currentTime = 0;
  sound();
  composite();
  const capture = output.captureStream(30);
  capture.addTrack(stream.stream.getAudioTracks()[0].clone());
  const chunks: Blob[] = [];
  const r = (rec = new MediaRecorder(capture, { videoBitsPerSecond: 6000000 }));
  r.ondataavailable = (e) => {
    if (e.data.size) chunks.push(e.data);
  };
  r.onstop = () => {
    capture.getTracks().forEach((x) => x.stop());
    save(
      new Blob(chunks, { type: r.mimeType }),
      r.mimeType.includes("mp4") ? "review.mp4" : "review.webm",
    );
    write("export", "↓ Export");
  };
  r.start(1000);
  write("export", "■ Stop & save");
  if (v.paused) play();
  const loop = () => {
    if (r.state === "recording") {
      composite();
      requestAnimationFrame(loop);
    }
  };
  loop();
}
$("export").onclick = () => {
  if (rec?.state === "recording") {
    rec.stop();
    return;
  }
  dialog(
    `<h2>Export review</h2><p>PNG captures the current view. CSV includes up to 50,000 processed samples in viewing order, including replays. Empty fields mean unavailable.</p><button id="png">Frame PNG</button><button id="csv">Samples CSV</button><p>Record from the current position. Recording includes source audio even when monitoring is muted. Pause or stop to save.</p><button id="record">Start recording</button>`,
  );
  $("png").onclick = () => {
    composite();
    output.toBlob((b) => b && save(b, "frame.png"));
    modal.close();
  };
  $("csv").onclick = () => {
    save(
      new Blob(
        [
          "seconds,iris_u,iris_v,lip_ratio,tip_x_px,tip_y_px,pitch_hz,level_dbfs\n" +
            log.map((r) => Object.values(r).join(",")).join("\n"),
        ],
        { type: "text/csv" },
      ),
      "samples.csv",
    );
    modal.close();
  };
  $("record").onclick = () => {
    modal.close();
    try {
      record();
    } catch {
      write("notice", "Recording unavailable in this browser.");
    }
  };
};
load();
tick();
$("depth").onclick = () => {
  if (!face.length || Math.abs(currentTime - v.currentTime) > 0.5) {
    dialog(
      "<h2>3D landmarks</h2><p>Pause on a visible face and wait for the tracker to lock.</p>",
    );
    return;
  }
  const snapshot = face,
    t = currentTime;
  v.pause();
  dialog(
    `<h2>3D landmarks</h2><p>${clock(t)} · ${snapshot.length} points · Estimated relative depth</p><canvas id="orbit" style="touch-action:none;cursor:grab" width="780" height="700"></canvas><p>Drag to rotate. Double-click to reset.</p>`,
  );
  const c = canvas("orbit"),
    g = c.getContext("2d")!;
  const xyz = snapshot.map((p) => [
    p.x * layer.width,
    p.y * layer.height,
    (p.z || 0) * layer.width,
  ]);
  const mid = [0, 1, 2].map(
    (j) => xyz.reduce((s, p) => s + p[j], 0) / xyz.length,
  );
  const scale =
    318 /
    Math.max(...xyz.map((p) => Math.hypot(...p.map((a, j) => a - mid[j]))));
  let yaw = 0.42,
    pitch = 0;
  function render() {
    const pts = xyz.map((p) => {
      const [x, y, z] = p.map((a, j) => (a - mid[j]) * scale);
      const d = z * Math.cos(yaw) - x * Math.sin(yaw);
      return [
        390 + x * Math.cos(yaw) + z * Math.sin(yaw),
        350 + y * Math.cos(pitch) - d * Math.sin(pitch),
        d * Math.cos(pitch) + y * Math.sin(pitch),
      ];
    });
    g.fillStyle = "#061118";
    g.fillRect(0, 0, c.width, c.height);
    for (const name of ["mesh", "eyes", "mouth"]) {
      g.lineWidth = name === "mesh" ? 1 : 3;
      g.strokeStyle = name === "mesh" ? green : name === "eyes" ? blue : pink;
      for (const { start, end } of edges[name]) {
        const a = pts[start],
          b = pts[end];
        g.globalAlpha =
          name === "mesh" ? Math.max(0.06, 0.32 - a[2] / 650) : 0.94;
        g.beginPath();
        g.moveTo(a[0], a[1]);
        g.lineTo(b[0], b[1]);
        g.stroke();
      }
    }
    g.globalAlpha = 1;
  }
  c.onpointerdown = (e) => c.setPointerCapture(e.pointerId);
  c.onpointermove = (e) => {
    if (c.hasPointerCapture(e.pointerId)) {
      yaw += e.movementX * 0.012;
      pitch -= e.movementY * 0.012;
      render();
    }
  };
  c.ondblclick = () => {
    yaw = pitch = 0;
    render();
  };
  render();
};
