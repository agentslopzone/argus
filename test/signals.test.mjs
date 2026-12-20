import test from "node:test";
import assert from "node:assert/strict";
import { eye, audio } from "../src/math.mjs";
test("screen direction mirrors", () => {
  const a = { x: 20, y: 40 },
    b = { x: 120, y: 40 };
  assert.deepEqual(eye(a, b, { x: 85, y: 45 }), [0.65, 0.05]);
  assert.deepEqual(eye(b, a, { x: 55, y: 45 }), [0.35, 0.05]);
  assert.equal(eye(a, a, a), null);
});
test("tones and silence", () => {
  assert.deepEqual(audio(new Float32Array(4096), 48000), [0, null]);
  for (const hz of [110, 220, 440]) {
    const [r, p] = audio(
      Float32Array.from(
        { length: 4096 },
        (_, i) => 0.3 * Math.sin((i * 2 * Math.PI * hz) / 48000),
      ),
      48000,
    );
    assert.ok(Math.abs(p - hz) < 3);
    assert.ok(Math.abs(r - 0.212) < 0.01);
  }
});
