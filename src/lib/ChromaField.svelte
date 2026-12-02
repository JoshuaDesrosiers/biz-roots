<script>
  // Giant letters drifting out from center, each split into
  // cyan / magenta / yellow (multiply) or R / G / B (screen, dark mode),
  // with a short chromatic motion smear trailing toward the center.
  import { onMount } from 'svelte'

  const SCALE = 0.5 // render resolution vs CSS pixels (lower = blurrier, cheaper)
  const COUNT = 14
  const LETTERS = 'bizroots'
  const FONT = 'Georgia, "Times New Roman", serif'

  let canvas

  onMount(() => {
    const ctx = canvas.getContext('2d')
    const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches
    let w, h, raf, pills

    const rand = (a, b) => a + Math.random() * (b - a)

    // Cycle shuffled b-i-z-r-o-o-t-s so every letter of the name shows up
    let bag = []
    const nextLetter = () => {
      if (!bag.length) bag = [...LETTERS].sort(() => Math.random() - 0.5)
      return bag.pop()
    }

    function spawn(initial) {
      return {
        ch: nextLetter(),
        ang: rand(0, Math.PI * 2),
        spin: rand(-0.35, 0.35), // small tilt keeps letters readable
        r: initial ? rand(0.4, 1.1) : rand(0.3, 0.42), // distance from center (fraction of diagonal/2)
        speed: rand(0.012, 0.028),
        size: rand(0.12, 0.26),
        split: rand(0.04, 0.08),
        life: 0,
      }
    }

    function resize() {
      w = Math.max(1, Math.round(innerWidth * SCALE))
      h = Math.max(1, Math.round(innerHeight * SCALE))
      canvas.width = w
      canvas.height = h
    }

    function glyph(ch, x, y, size, rot) {
      ctx.save()
      ctx.translate(x, y)
      ctx.rotate(rot)
      ctx.font = `bold ${size}px ${FONT}`
      ctx.fillText(ch, 0, 0)
      ctx.restore()
    }

    function frame(dt) {
      const dark = document.documentElement.classList.contains('dark')
      const inks = dark ? ['#ff2a6d', '#22ff88', '#2a7bff'] : ['#00e5ff', '#ff2bd6', '#ffe600']
      const diag = Math.hypot(w, h) / 2
      const cx = w / 2
      const cy = h / 2

      ctx.globalCompositeOperation = 'source-over'
      ctx.clearRect(0, 0, w, h)
      ctx.globalCompositeOperation = dark ? 'screen' : 'multiply'
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'

      for (let i = 0; i < pills.length; i++) {
        const p = pills[i]
        p.r += p.speed * dt
        p.life = Math.min(1, p.life + dt * 0.6)
        if (p.r > 1.3) pills[i] = spawn(false)

        // Fade in away from center (keeps headline clean) and in from spawn
        const fade = Math.min(1, Math.max(0, (p.r - 0.32) / 0.25)) * p.life
        const dx = Math.cos(p.ang)
        const dy = Math.sin(p.ang)
        const x = cx + dx * p.r * diag
        const y = cy + dy * p.r * diag
        const size = p.size * diag * (0.7 + p.r * 0.5)
        const s = size * p.split
        const rot = p.spin

        // Faint smear copies trailing toward the center, then the crisp letter
        for (let t = 3; t >= 0; t--) {
          ctx.globalAlpha = (t === 0 ? (dark ? 0.85 : 0.75) : 0.12 / t) * fade
          const back = t * size * 0.06
          inks.forEach((c, k) => {
            ctx.fillStyle = c
            const off = s * (k - 1) - back
            glyph(p.ch, x + dx * off, y + dy * off, size, rot)
          })
        }
      }
      ctx.globalAlpha = 1
    }

    resize()
    pills = Array.from({ length: COUNT }, () => {
      const p = spawn(true)
      p.life = 1
      return p
    })

    if (reduced) {
      frame(0)
    } else {
      let prev = performance.now()
      const loop = (t) => {
        const dt = Math.min(0.05, (t - prev) / 1000)
        prev = t
        frame(dt)
        raf = requestAnimationFrame(loop)
      }
      raf = requestAnimationFrame(loop)
    }

    const onResize = () => {
      resize()
      if (reduced) frame(0)
    }
    addEventListener('resize', onResize)

    return () => {
      cancelAnimationFrame(raf)
      removeEventListener('resize', onResize)
    }
  })
</script>

<div class="pointer-events-none fixed inset-0 -z-10 overflow-hidden" aria-hidden="true">
  <canvas bind:this={canvas} class="h-full w-full blur-[1.5px]"></canvas>
  <!-- grain -->
  <svg class="absolute inset-0 h-full w-full opacity-[0.18] mix-blend-overlay">
    <filter id="grain">
      <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" stitchTiles="stitch" />
    </filter>
    <rect width="100%" height="100%" filter="url(#grain)" />
  </svg>
</div>
