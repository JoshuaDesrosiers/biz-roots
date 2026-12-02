<script>
  // Blotter-style sweep intro.
  // A black ink band (curved, finely glitch-sliced) sweeps left → right, cutting
  // away the curtain. The ink is drawn into a mask and run through a WebGL port of
  // Blotter's ChannelSplitMaterial: R/G/B sampled at offsets with motion blur +
  // grain, so the fringes (washed blue / red / orange) come from the same maths as
  // the headline. Split + blur scale with the sweep's speed.
  import { onMount } from 'svelte'

  let { ondone = () => {} } = $props()

  const FONT = '"Cormorant Garamond", Georgia, serif'
  const HOLD = 1200 // wordmark on solid curtain (anticipation)
  const SWEEP = 1800 // edge travels across the screen
  const GLITCH_EVERY = 40 // slice jitter re-roll interval
  const MASK_SCALE = 0.5 // mask/GL resolution vs CSS px (blur hides it)

  let curtainEl
  let glEl
  let gone = $state(false)
  let painted = $state(false)

  const VERT = `
    attribute vec2 aPos;
    varying vec2 vUv;
    void main() {
      vUv = aPos * 0.5 + 0.5;
      gl_Position = vec4(aPos, 0.0, 1.0);
    }`

  // Port of Blotter ChannelSplitMaterial (horizontal split, motion blur, alpha grain)
  const FRAG = `
    precision mediump float;
    uniform sampler2D uMask;
    uniform vec2 uRes;
    uniform float uOffset;
    uniform float uBlur;
    uniform float uTime;
    uniform vec3 uPaper;
    uniform vec3 uInk;
    varying vec2 vUv;

    float random(vec2 c) { return fract(sin(dot(c, vec2(12.9898, 78.233))) * 43758.5453); }

    float blurA(vec2 uv) {
      float acc = 0.0;
      for (int i = 0; i < 24; i++) {
        float f = float(i) / 23.0 - 0.5;
        acc += texture2D(uMask, uv + vec2(f * uBlur / uRes.x, 0.0)).a;
      }
      float a = acc / 24.0;
      float noise = random(floor(uv * uRes / 2.0) + fract(uTime)) * 0.125;
      a -= noise * (1.0 - a);
      // Sharpen: solid ink core, soft grainy fringe
      return smoothstep(0.03, 0.8, a);
    }

    void main() {
      vec2 k = vec2(uOffset / uRes.x, 0.0);
      float aR = blurA(vUv + k);
      float aG = blurA(vUv);
      float aB = blurA(vUv - k);
      vec3 col = vec3(mix(uPaper.r, uInk.r, aR), mix(uPaper.g, uInk.g, aG), mix(uPaper.b, uInk.b, aB));
      float a = max(aR, max(aG, aB)); // no paper-coloured veil where fringes are faint
      gl_FragColor = vec4(col * a, a); // premultiplied
    }`

  onMount(() => {
    const skip = (why = '') => {
      if (why) console.warn('intro skipped:', why)
      gone = true
      ondone()
    }
    // Debug: ?introAt=0.45 freezes a single frame at that sweep progress
    const freezeAt = parseFloat(new URLSearchParams(location.search).get('introAt'))
    const frozen = !Number.isNaN(freezeAt)
    if (!frozen && matchMedia('(prefers-reduced-motion: reduce)').matches) return skip()

    const gl = glEl.getContext('webgl', { premultipliedAlpha: true, alpha: true })
    if (!gl) return skip('no webgl')

    const cctx = curtainEl.getContext('2d')
    const mask = document.createElement('canvas')
    const mctx = mask.getContext('2d')
    const dpr = Math.min(devicePixelRatio || 1, 2)

    const dark = document.documentElement.classList.contains('dark')
    const paper = dark ? '#121212' : '#ffffff'
    const paperRGB = dark ? [0.071, 0.071, 0.071] : [1, 1, 1]
    const inkRGB = dark ? [0.95, 0.95, 0.95] : [0.02, 0.02, 0.02]
    const wordInk = dark ? '#f5f5f5' : '#1a1a1a'

    const rand = (a, b) => a + Math.random() * (b - a)
    const clamp01 = (t) => Math.min(1, Math.max(0, t))
    const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2)
    const easeSpeed = (t) => (t < 0.5 ? 12 * t * t : 3 * Math.pow(-2 * t + 2, 2)) / 3 // 0..1

    // ---- GL setup ----
    function compile(type, src) {
      const sh = gl.createShader(type)
      gl.shaderSource(sh, src)
      gl.compileShader(sh)
      if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(sh))
      return sh
    }
    let prog
    try {
      prog = gl.createProgram()
      gl.attachShader(prog, compile(gl.VERTEX_SHADER, VERT))
      gl.attachShader(prog, compile(gl.FRAGMENT_SHADER, FRAG))
      gl.linkProgram(prog)
      if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(prog))
    } catch (e) {
      console.warn(e)
      return skip('shader: ' + e.message)
    }
    gl.useProgram(prog)

    const buf = gl.createBuffer()
    gl.bindBuffer(gl.ARRAY_BUFFER, buf)
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW)
    const aPos = gl.getAttribLocation(prog, 'aPos')
    gl.enableVertexAttribArray(aPos)
    gl.vertexAttribPointer(aPos, 2, gl.FLOAT, false, 0, 0)

    const tex = gl.createTexture()
    gl.bindTexture(gl.TEXTURE_2D, tex)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true)

    const U = Object.fromEntries(
      ['uRes', 'uOffset', 'uBlur', 'uTime', 'uPaper', 'uInk'].map((n) => [n, gl.getUniformLocation(prog, n)])
    )
    gl.uniform3fv(U.uPaper, paperRGB)
    gl.uniform3fv(U.uInk, inkRGB)
    gl.enable(gl.BLEND)
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA)

    // ---- sizing ----
    let W, H, MW, MH
    function resize() {
      W = innerWidth
      H = innerHeight
      curtainEl.width = W * dpr
      curtainEl.height = H * dpr
      cctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      MW = Math.max(1, Math.round(W * MASK_SCALE))
      MH = Math.max(1, Math.round(H * MASK_SCALE))
      mask.width = glEl.width = MW
      mask.height = glEl.height = MH
      mctx.setTransform(MASK_SCALE, 0, 0, MASK_SCALE, 0, 0) // draw mask in CSS px
      gl.viewport(0, 0, MW, MH)
      gl.uniform2f(U.uRes, MW, MH)
    }

    // ---- shape ----
    let slices = []
    let lastGlitch = -Infinity
    let remnants = []

    function rollSlices(intensity) {
      slices = []
      let y = 0
      while (y < H) {
        const h = rand(2, 14)
        const tear = Math.random() < 0.08 * intensity
        slices.push({ y, h, dx: tear ? rand(-1, 1) * W * 0.02 : rand(-1, 1) * 5 * intensity })
        y += h
      }
    }

    // Smooth 0..1 drifting noise along the edge
    function wobble(y, t, seed) {
      const v = y / H
      return (
        0.5 +
        0.5 *
          (0.55 * Math.sin(v * (5 + seed * 2.3) + t / (320 + seed * 70) + seed * 11) +
            0.3 * Math.sin(v * (11 + seed * 3.7) - t / (220 + seed * 50) + seed * 5) +
            0.15 * Math.sin(v * (23 + seed * 5.1) + t / 170 + seed * 3))
      )
    }

    // Curved, drifting edge with a bow that pushes the middle ahead
    function curve(y, t, amp) {
      const v = y / H
      const bow = 1 - Math.pow((y - H / 2) / (H / 2), 2)
      return amp * (0.55 * Math.sin(v * Math.PI * 1.4 + t / 650) + 0.3 * Math.sin(v * Math.PI * 3.3 - t / 410)) + amp * 0.9 * bow
    }

    function wordmark() {
      const size = Math.max(48, Math.min(W * 0.09, 120))
      cctx.font = `300 ${size}px ${FONT}`
      if ('letterSpacing' in cctx) cctx.letterSpacing = `${size * 0.08}px`
      cctx.textAlign = 'center'
      cctx.textBaseline = 'middle'
      cctx.fillStyle = wordInk
      cctx.fillText('bizroots', W / 2, H / 2)
    }

    let raf, start
    let cancelled = false

    function frame(now) {
      if (cancelled) return
      start ??= now
      const t = frozen ? HOLD + freezeAt * SWEEP : now - start
      const s = clamp01((t - HOLD) / SWEEP)
      const unit = Math.min(W, H)
      const band = Math.max(16, unit * 0.045)
      const amp = unit * 0.07
      const speed = s > 0 && s < 1 ? easeSpeed(s) : 0
      const blur = 6 + speed * unit * 0.06
      const offset = 3 + speed * unit * 0.028
      const reach = amp * 2 + band * 2 + blur + offset
      const X = ease(s) * (W + reach * 2) - reach

      const intensity = s > 0 && s < 1 ? 0.3 + Math.sin(Math.PI * s) * 0.7 : 0
      const reroll = intensity > 0 && now - lastGlitch > GLITCH_EVERY
      if (reroll) {
        rollSlices(intensity)
        lastGlitch = now
      }
      remnants = remnants.filter((r) => now - r.born < r.life)

      // Curtain
      cctx.globalCompositeOperation = 'source-over'
      cctx.clearRect(0, 0, W, H)
      cctx.fillStyle = paper
      cctx.fillRect(0, 0, W, H)
      wordmark()

      // Ink mask
      mctx.clearRect(0, 0, W, H)
      mctx.fillStyle = '#000'

      if (s > 0) {
        cctx.globalCompositeOperation = 'destination-out'
        for (const sl of slices) {
          const mid = sl.y + sl.h / 2
          const edge = X + curve(mid, t, amp) + sl.dx
          const core = band * (0.35 + 1.1 * wobble(mid, t, 0)) // ink swells + pinches

          cctx.fillRect(0, sl.y, Math.max(0, edge), sl.h + 0.5)
          if (s < 1) mctx.fillRect(edge - core / 2, sl.y, core, sl.h + 0.5)

          if (reroll && Math.random() < 0.04 * intensity) {
            remnants.push({
              x: edge - rand(band, band * 8),
              y: sl.y,
              w: rand(2, Math.max(4, band * 0.4)),
              h: Math.min(5, sl.h * rand(0.3, 0.8)),
              born: now,
              life: rand(600, 1400),
            })
          }
        }
      }

      // Remnant ink specks (they get split + blurred too), flicker as they fade
      for (const r of remnants) {
        const age = (now - r.born) / r.life
        if (Math.random() < 0.15 + age * 0.45) continue
        mctx.globalAlpha = 1 - age * age
        mctx.fillRect(r.x + rand(-1, 1) * 1.5, r.y, r.w, r.h)
      }
      mctx.globalAlpha = 1

      // Channel split pass
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, mask)
      gl.uniform1f(U.uOffset, offset * MASK_SCALE)
      gl.uniform1f(U.uBlur, blur * MASK_SCALE)
      gl.uniform1f(U.uTime, Math.random())
      gl.clearColor(0, 0, 0, 0)
      gl.clear(gl.COLOR_BUFFER_BIT)
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4)

      painted = true
      if (frozen) return

      if (t >= HOLD + SWEEP && !remnants.length) {
        gone = true
        ondone()
        return
      }
      raf = requestAnimationFrame(frame)
    }

    resize()
    const onResize = () => {
      resize()
      if (frozen) frame(performance.now())
    }
    addEventListener('resize', onResize)
    if (frozen) frame(performance.now())
    else raf = requestAnimationFrame(frame)

    return () => {
      cancelled = true
      cancelAnimationFrame(raf)
      removeEventListener('resize', onResize)
      gl.getExtension('WEBGL_lose_context')?.loseContext()
    }
  })
</script>

{#if !gone}
  <div
    style="z-index: 9999"
    class="pointer-events-none fixed inset-0 {painted ? '' : 'bg-paper dark:bg-night'}"
    aria-hidden="true"
  >
    <canvas bind:this={curtainEl} class="absolute inset-0 h-full w-full"></canvas>
    <canvas bind:this={glEl} class="absolute inset-0 h-full w-full"></canvas>
  </div>
{/if}
