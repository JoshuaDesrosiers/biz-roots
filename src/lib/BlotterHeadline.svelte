<script>
  // Live Blotter.js headline.
  // effect 'split': RGB channel split that breathes; pointer speed/angle push it.
  // effect 'liquid': wobbling liquid distort; pointer speed raises volatility.
  import { onMount } from 'svelte'

  let { lines = [], effect = 'split', scale = 1 } = $props()

  const FAMILY = 'Georgia, "Times New Roman", serif'
  let host
  let fallback = $state(true) // plain text until Blotter mounts (or if WebGL fails)

  onMount(() => {
    const Blotter = window.Blotter
    if (!Blotter?.ChannelSplitMaterial || (effect === 'liquid' && !Blotter.LiquidDistortMaterial)) return

    const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches
    let blotter, material, raf, resizeTimer
    let energy = 0 // decays; bumped by pointer movement
    let angle = 45
    let last = null

    const isDark = () => document.documentElement.classList.contains('dark')

    function fitSize() {
      const target = (innerWidth >= 1024 ? 48 : innerWidth >= 640 ? 36 : 30) * scale
      const ctx = document.createElement('canvas').getContext('2d')
      ctx.font = `100px ${FAMILY}`
      const widest = Math.max(...lines.map((l) => ctx.measureText(l).width)) / 100
      const avail = host.clientWidth - 8
      return Math.max(16, Math.min(target, Math.floor(avail / widest)))
    }

    function build() {
      teardown()
      const dark = isDark()
      const size = fitSize()
      const pad = Math.round(size * 0.45)

      const texts = lines.map(
        (l) =>
          new Blotter.Text(l, {
            family: FAMILY,
            size,
            leading: 1.35,
            // Light-on-dark reads heavier (and split fringes add toward white), so dim it
            fill: dark ? '#c8c8c8' : '#1a1a1a',
            paddingLeft: pad,
            paddingRight: pad,
            paddingTop: Math.round(pad * 0.4),
            paddingBottom: Math.round(pad * 0.4),
          })
      )

      if (effect === 'liquid') {
        material = new Blotter.LiquidDistortMaterial()
        material.uniforms.uSpeed.value = 0.35
        material.uniforms.uVolatility.value = 0.06
        material.uniforms.uSeed.value = 0.2
      } else {
        material = new Blotter.ChannelSplitMaterial()
        material.uniforms.uOffset.value = 0.02
        material.uniforms.uRotation.value = angle
        material.uniforms.uApplyBlur.value = 1
        material.uniforms.uAnimateNoise.value = 1
      }

      blotter = new Blotter(material, { texts })
      texts.forEach((t) => {
        const row = document.createElement('div')
        row.className = 'flex justify-center'
        host.appendChild(row)
        const scope = blotter.forText(t)
        // Blend color = page background, so split edges anti-alias cleanly
        const blend = scope.material?.uniforms?.uBlendColor
        if (blend) blend.value = dark ? [0.071, 0.071, 0.071, 1] : [1, 1, 1, 1]
        scope.appendTo(row)
      })
      fallback = false
    }

    function teardown() {
      try {
        blotter?.stop?.()
        blotter?.teardown?.()
      } catch {}
      blotter = null
      if (host) host.innerHTML = ''
    }

    function tick(t) {
      energy *= 0.94
      if (effect === 'liquid') {
        material.uniforms.uVolatility.value = Math.min(0.3, 0.05 + energy * 1.6)
      } else {
        const k = isDark() ? 0.55 : 1 // smaller split in dark mode keeps weight even
        const breathe = 0.018 + Math.sin(t / 900) * 0.008
        material.uniforms.uOffset.value = Math.min(0.16, (breathe + energy) * k)
        material.uniforms.uRotation.value = angle
      }
      raf = requestAnimationFrame(tick)
    }

    function onPointer(e) {
      if (last) {
        const dx = e.clientX - last.x
        const dy = e.clientY - last.y
        energy = Math.min(0.14, energy + Math.hypot(dx, dy) * 0.0009)
      }
      last = { x: e.clientX, y: e.clientY }
      // Split direction follows pointer around the screen center
      const deg = (Math.atan2(e.clientY - innerHeight / 2, e.clientX - innerWidth / 2) * 180) / Math.PI
      angle = (deg + 360) % 360
    }

    function onResize() {
      clearTimeout(resizeTimer)
      resizeTimer = setTimeout(build, 200)
    }

    try {
      build()
    } catch {
      fallback = true
      return
    }

    // Rebuild colors when theme toggles
    const themeObs = new MutationObserver(build)
    themeObs.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] })
    addEventListener('resize', onResize)
    if (!reduced) {
      addEventListener('pointermove', onPointer)
      raf = requestAnimationFrame(tick)
    }

    return () => {
      cancelAnimationFrame(raf)
      clearTimeout(resizeTimer)
      themeObs.disconnect()
      removeEventListener('resize', onResize)
      removeEventListener('pointermove', onPointer)
      teardown()
    }
  })
</script>

<h1 class={fallback ? 'text-center text-3xl leading-snug sm:text-4xl sm:leading-snug lg:text-5xl lg:leading-snug' : 'sr-only'}>
  {#each lines as line}<span class="block">{line}</span>{/each}
</h1>
<div bind:this={host} class="w-full select-none" aria-hidden="true"></div>
