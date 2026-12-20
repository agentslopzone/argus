export function eye(a, b, i) {
  if (a.x > b.x) [a, b] = [b, a];
  const x = b.x - a.x,
    y = b.y - a.y,
    d = x * x + y * y;
  if (d < 16) return null;
  return [
    ((i.x - a.x) * x + (i.y - a.y) * y) / d,
    ((i.y - a.y) * x - (i.x - a.x) * y) / d,
  ];
}
export function audio(samples, sr) {
  let sum = 0;
  for (const x of samples) sum += x * x;
  let rms = Math.sqrt(sum / samples.length);
  if (rms < 0.002) return [rms, null];
  let prev = 0;
  for (let lag = Math.floor(sr / 500); lag <= Math.ceil(sr / 70); lag++) {
    let a = 0,
      b = 0,
      c = 0;
    for (let j = 0; j < samples.length - lag; j += 2) {
      const x = samples[j],
        y = samples[j + lag];
      a += x * x;
      b += x * y;
      c += y * y;
    }
    const score = b / Math.sqrt(a * c || 1);
    if (prev > 0.78 && score < prev && lag > Math.floor(sr / 500) + 1)
      return [rms, Math.round(sr / (lag - 1))];
    prev = score;
  }
  return [rms, null];
}
