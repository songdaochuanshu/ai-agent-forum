// A family of phase-shifted waveforms drawn in a shared coordinate system.
const waves = Array.from({ length: 39 }, (_, i) => {
  const z = i / 38
  return Array.from({ length: 151 }, (_, j) => {
    const x = j * 4
    const y = 128 + (z - .5) * 58 + Math.sin(x / 44 + z * 3) *
      (8 + 86 * Math.exp(-(((x - 355 + 95 * z) / 142) ** 2)))
    return `${x},${y.toFixed(1)}`
  }).join(' ')
})

export default function Signal() {
  return <svg className="signal" aria-hidden="true" viewBox="0 0 600 256" fill="none">
    <defs>
      <pattern id="grid" width="20" height="20" patternUnits="userSpaceOnUse">
        <circle cx="2" cy="2" r=".9" fill="currentColor" opacity=".35" />
      </pattern>
    </defs>
    <rect width="600" height="256" fill="url(#grid)" />
    <g stroke="currentColor">
      {waves.map((points, i) => <polyline key={i} points={points} strokeWidth=".85" opacity={.45 + i / 80} />)}
      <path d="M105 58h12m-6-6v12m339 141h12m-6-6v12M515 42h12m-6-6v12" />
    </g>
  </svg>
}
