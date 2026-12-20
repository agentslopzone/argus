<div align="center">

![ARGUS](docs/cover.png)

# One video. Four ways to read it.

**Inspect eyes, lips, hands and audio on one timeline.**

[Open the live studio ↗](https://argus-motion-zostaff.vercel.app) · [Run locally](#run-locally) · [Measurement guide](docs/MEASUREMENTS.md)

![ARGUS studio](docs/studio.jpg)

</div>

## See it in action

Open the synthetic calibration clip, press **Space**, then turn on sound. A camera moves across one AI-generated portrait while the soundtrack plays known test tones. The subject stays still, showing how camera movement affects tracking.

| Original | Landmark overlay |
| --- | --- |
| ![Original](docs/original.jpg) | ![Landmarks](docs/tracked.jpg) |

## Explore the face mesh

Pause on a clearly visible face. Choose **3D view** and drag to rotate its landmark geometry. Double-click to return to the front. Depth is estimated from landmarks.

![Rotating face mesh](docs/orbit.gif)

## Four signal panels

<table><tr><td><img src="docs/eyes.jpg"><br><b>01 · Iris position</b><br>Compare the marker with the eye corners.</td><td><img src="docs/lips.jpg"><br><b>02 · Lip aperture</b><br>Inner lip gap relative to mouth width.</td></tr><tr><td><img src="docs/finger.jpg"><br><b>03 · Hand tracking</b><br>Follow the detected index fingertip.</td><td><img src="docs/signal.jpg"><br><b>04 · Audio</b><br>Listen and inspect pitch and signal level.</td></tr></table>

![Timeline and filmstrip](docs/timeline.jpg)

## Controls and export

| Control | Action |
| --- | --- |
| Space | Play / pause |
| ← / → | Step through video |
| O | Toggle overlays |
| Motion | Highlight changed pixels |
| 0.25×–1.5× | Change playback speed |

PNG saves the current frame. CSV exports recent samples. Recording captures annotated playback and source audio. Inspect the result before sharing.

![ARGUS on a mobile browser](docs/mobile.jpg)

## Run locally

Requires Node.js 22.12+, npm, Git and curl.

~~~sh
git clone https://github.com/agentslopzone/argus.git
cd argus
npm ci
npm test
npm run dev
~~~

Initial setup downloads versioned MediaPipe models, verifies their SHA-256 digests and builds the worker. Use a recent Chromium browser. Video stays in the browser through local object URLs.

## Measurements and limits

The face mesh is a set of detected landmarks. Iris position is relative to eye width. Lip motion is the inner gap divided by mouth width. Hand coordinates use source pixels. Pitch and RMS are sampled during playback. Motion compares low-resolution image samples.

Sampling depends on the device and may skip frames. Hands can switch order. Audio and video buffers can drift. These measurements do not identify people, infer intent or determine truthfulness. See the [measurement guide](docs/MEASUREMENTS.md).

[MIT license](LICENSE) · Built with [MediaPipe Face Landmarker](https://ai.google.dev/edge/mediapipe/solutions/vision/face_landmarker/web_js) and [Hand Landmarker](https://ai.google.dev/edge/mediapipe/solutions/vision/hand_landmarker/web_js).
