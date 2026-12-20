<a href="https://argus-motion-zostaff.vercel.app"><img src="docs/cover.png" width="100%" alt="ARGUS · Motion analysis lab. From a single frame to 478 facial landmarks. Open the live studio."></a>

<h1 align="center">One video. Four ways to read it.</h1>

<p align="center">Inspect eyes, lips, hands and audio on one timeline.<br>Runs in your browser. No sign-up or video upload.</p>

<p align="center">
  <a href="https://argus-motion-zostaff.vercel.app"><img src="docs/open.png" width="193" alt="Open ARGUS ↗"></a>
</p>

<p align="center">
  <a href="#first-pass">Try the sample</a> &nbsp; · &nbsp;
  <a href="#gallery">Visual guide</a> &nbsp; · &nbsp;
  <a href="#run-locally">Run locally</a> &nbsp; · &nbsp;
  <a href="docs/MEASUREMENTS.md">Measurement notes</a>
</p>

<a href="https://argus-motion-zostaff.vercel.app"><img src="docs/studio.jpg" width="100%" alt="ARGUS studio with the face mesh, hand skeleton, four signal panels and the filmstrip"></a>

## First pass

**Can a fingertip move 20 pixels while the hand stays still?**

Open the [ten-second calibration clip](https://argus-motion-zostaff.vercel.app) and press **Space**. Watch the amber dot on the raised index finger. Its coordinates change as the camera moves. Press **O** to hide the overlay and check the source.

| Original | Tracked |
| --- | --- |
| ![Clean studio portrait](docs/original.jpg) | ![The same frame with the detected landmarks](docs/tracked.jpg) |

The sample uses a camera move over a single AI-generated portrait. The subject never moves. It’s a quick way to see how camera motion and tracking jitter affect a measurement. The soundtrack is a series of test tones.

Want to try it on an interview? Drag a local video into the studio, slow it to **0.5×**, and compare the first visible gesture with the sound you hear.

## Gallery

### Rotate the face

<table>
<tr>
<td width="45%"><a href="docs/orbit.gif"><img src="docs/orbit.gif" width="100%" alt="Animated orbit of the 478 detected face landmarks"></a></td>
<td width="55%">
<h3>Explore a single frame in 3D</h3>
<p>Pause when a face is clearly visible. Select <b>3D view</b> and drag to turn the mesh. Double-click to return to a frontal view.</p>
<p>The same points form the cheeks, the eye contours and the lips. Turn the mesh sideways to inspect the estimated depth of the nose.</p>
<p><a href="docs/MEASUREMENTS.md#face-geometry">How the depth view works →</a></p>
</td>
</tr>
</table>

### Inspect four signals

<table>
<tr>
<td width="50%" valign="top">
<img src="docs/eyes.jpg" width="100%" alt="Left and right eye crops with iris markers">
<h4>01 &nbsp; Eyes</h4>
<p>Check the iris marker against the eye corners. If a blink obscures the iris, inspect the crop before interpreting the numbers.</p>
</td>
<td width="50%" valign="top">
<img src="docs/lips.jpg" width="100%" alt="Mouth detail and aperture trace">
<h4>02 &nbsp; Lips</h4>
<p>Compare the opening between the inner lips with the width of the mouth. The ratio helps you review a change in articulation.</p>
</td>
</tr>
<tr>
<td valign="top">
<img src="docs/finger.jpg" width="100%" alt="Index fingertip and pixel coordinates">
<h4>03 &nbsp; Hands</h4>
<p>Follow the tip of the index finger in source pixels. With one visible hand, a short trail shows recent positions.</p>
</td>
<td valign="top">
<img src="docs/signal.jpg" width="100%" alt="Pitch in hertz and audio level in dBFS">
<h4>04 &nbsp; Audio</h4>
<p>Play the clip to see pitch and signal level. Unmute to compare the sound with the moving trace. The sample tones give you a known reference.</p>
</td>
</tr>
</table>

### Find the moment

![Video transport, filmstrip and playhead](docs/timeline.jpg)

| Control | What changes |
| --- | --- |
| **Space** | Play or pause |
| **←** / **→** | Move about 33 ms on an imported clip or 42 ms on the sample |
| **O** | Compare the overlay with the original |
| **Motion** | Highlight pixels that changed between processed images |
| **0.25× – 1.5×** | Adjust playback speed |
| **3D view** | Rotate the current face landmarks |

The arrow keys move by time. On a variable-frame-rate recording, a step can repeat or skip a frame.

### Take the review with you

<table>
<tr>
<td width="33%" valign="top"><img src="docs/mobile.jpg" width="100%" alt="ARGUS in a narrow mobile browser"></td>
<td width="67%" valign="top">
<h3>From a phone to the edit desk</h3>
<p>On a narrow screen, transport controls sit directly below the video. The four panels stay visible underneath.</p>
<img src="docs/export.jpg" width="100%" alt="The export dialog with PNG, CSV and real-time recording options">
<p><b>Frame PNG</b> saves the current view. <b>Samples CSV</b> keeps the most recent 50,000 readings in viewing order. <b>Start recording</b> captures annotated playback until you pause or stop.</p>
<p>Recordings include the source audio even when monitoring is muted. Check the file before sharing.</p>
</td>
</tr>
</table>

## Run locally

Use Node.js 22.12 or newer, npm, Git and curl. A recent desktop Chrome is the best-tested browser.

~~~sh
git clone https://github.com/agentslopzone/argus.git
cd argus
npm ci
npm test
npm run dev
~~~

Open the local URL printed by Vite. Initial setup downloads two versioned Google MediaPipe models, verifies their SHA-256 digests and builds the worker. Allow time for the first load.

For production, run `npm run build` followed by `npm run preview`. Serve the contents of `dist/` at the root of an HTTP origin. For a fresh build of the worker after changing `src/vision.ts`, restart the dev server.

## Inside ARGUS

![Data flow from the local video through two parallel analysis paths to the review and export controls](docs/pipeline.svg)

| Component | Responsibility |
| --- | --- |
| [Vision worker](src/vision.ts) | Face and hand landmarks on sampled images |
| [Signal math](src/math.mjs) | Iris projection, pitch and RMS amplitude |
| [Studio](src/main.ts) | Decoding, drawing, replay, 3D orbit and export |
| [Signal tests](test/signals.test.mjs) | Mirroring, degenerate geometry, tones and silence |

## Privacy and limits

Selected files stay in the browser through local object URLs. The app has no media upload endpoint, account system or analytics. The hosting provider can see requests for site assets. Use footage you have permission to process.

ARGUS samples frames at a rate your device can sustain. A fast gesture may fall between samples. Hands can switch order. Audio and video buffers can introduce timing differences. A line on the screen cannot tell you who someone looked at, what they intended or whether they told the truth.

Read the [measurement notes](docs/MEASUREMENTS.md) before interpreting the CSV. Original code is [MIT licensed](LICENSE). Third-party libraries and models retain their own terms. Built with [MediaPipe Face Landmarker](https://ai.google.dev/edge/mediapipe/solutions/vision/face_landmarker/web_js) and [Hand Landmarker](https://ai.google.dev/edge/mediapipe/solutions/vision/hand_landmarker/web_js).

<p align="center"><a href="https://argus-motion-zostaff.vercel.app"><b>Open the live studio ↗</b></a></p>
