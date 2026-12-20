# What the numbers mean

| Readout | Measurement | Limitation |
| --- | --- | --- |
| Face mesh | Landmark connections on one detected face | No persistent person ID |
| Iris X / Y | Centre of the screen-left iris projected onto and across the eye axis, in eye widths | No gaze target or world angle |
| Lip motion | Inner lip gap divided by mouth width | No transcription or lip reading |
| Hand | First detected index tip in source pixels, up to two skeletons | Ordering may swap. The short trail is for a single visible hand |
| Signal | Estimated periodic frequency and RMS dBFS during playback | Music and noise can affect both |
| Motion | Difference of green-channel samples at 160 × 90 | No background recovery |

CSV rows are sampled in viewing order, including seeks and replays, with up to 50,000 recent rows. Blanks indicate missing readings. Sampling depends on hardware and can skip frames. Web Audio and video times can differ due to buffering. The display is approximate. No inference of truthfulness, identity, emotion or intent.

## Face geometry

The worker returns normalized x, y and relative z coordinates. The orbit view multiplies x and z by the source width, y by the source height, centres all points and applies two rotations. Depth is estimated. You cannot measure a person's physical dimensions from this view.

## CSV fields

The first column, `seconds`, is the media time requested for the visual sample. Sampling follows playback and can repeat a time after a seek. Keep the row order if you need to reconstruct what the reviewer saw.

- `iris_u` runs from the screen-left corner towards the screen-right corner of the eye on screen left. `iris_v` measures perpendicular displacement relative to the midpoint, positive downwards. Both are in units of eye width. A simple eyelid-gap check suppresses some blink readings.
- `lip_ratio` is a fraction. The panel multiplies it by 100. A reading of 0.23 becomes 23%.
- `tip_x_px` and `tip_y_px` start from the top-left corner of the source frame. Two visible hands may swap result order. Do not join the positions of two different hands.
- `pitch_hz` is estimated by normalized autocorrelation. Periodic music can produce a strong reading. `level_dbfs` is rounded from 20 times the base-10 logarithm of RMS amplitude. The analyser samples 4,096 audio values. It cannot supply word boundaries.

## Reproduce the calibration

Use the [included sample](../public/studio.mp4) with the player at 1×. Test tones change every 625 ms. In the first four windows the fundamentals are 165, 220, 277 and 330 Hz. Check away from note boundaries. The test suite checks independent sine waves and silence.

In the sample, all apparent hand motion comes from camera movement or estimator variation. For a real comparison, fix the camera and record a stationary reference. Inspect the unmarked image whenever the trace changes abruptly.

[Return to the studio guide](../README.md)
