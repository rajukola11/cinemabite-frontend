// A short two-tone chime for new orders, generated with WebAudio (no audio file to ship).
// Browsers only allow sound after a user gesture, so the board has a "Sound on" button.

let ctx = null

export function soundReady() {
  return ctx?.state === 'running'
}

export async function enableSound() {
  ctx ??= new (window.AudioContext || window.webkitAudioContext)()
  if (ctx.state !== 'running') await ctx.resume()
  return soundReady()
}

export function disableSound() {
  ctx?.suspend()
}

export function chime() {
  if (!soundReady()) return
  const now = ctx.currentTime
  ;[
    [880, 0],
    [1320, 0.14],
  ].forEach(([freq, at]) => {
    const osc = ctx.createOscillator()
    const gain = ctx.createGain()
    osc.type = 'sine'
    osc.frequency.value = freq
    gain.gain.setValueAtTime(0.0001, now + at)
    gain.gain.exponentialRampToValueAtTime(0.25, now + at + 0.02)
    gain.gain.exponentialRampToValueAtTime(0.0001, now + at + 0.35)
    osc.connect(gain).connect(ctx.destination)
    osc.start(now + at)
    osc.stop(now + at + 0.4)
  })
}
