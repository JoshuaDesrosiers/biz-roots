<script>
  import AnaglyphIntro from './lib/AnaglyphIntro.svelte'
  import Home from './pages/Home.svelte'
  import Resources from './pages/Resources.svelte'
  import Networks from './pages/Networks.svelte'
  import { route } from './lib/router.svelte.js'
  import { session, signIn, logOut } from './lib/session.svelte.js'

  let dark = $state(document.documentElement.classList.contains('dark'))
  let introDone = $state(false)

  function toggleTheme() {
    dark = !dark
    document.documentElement.classList.toggle('dark', dark)
    try {
      localStorage.setItem('theme', dark ? 'dark' : 'light')
    } catch {}
  }

  const links = [
    { label: 'Resources', name: 'resources' },
    { label: 'Networks', name: 'networks' },
  ]
</script>

{#if !introDone}
  <AnaglyphIntro ondone={() => (introDone = true)} />
{/if}

<div class="flex min-h-svh flex-col px-6 py-8 sm:px-12 sm:py-10">
  <header class="flex items-center justify-between gap-4">
    <a href="#/" class="anaglyph font-logo text-3xl font-light tracking-[0.08em] sm:text-4xl">bizroots</a>

    <nav class="flex items-center gap-5 text-base sm:gap-8 sm:text-lg">
      {#each links as link}
        <a
          href="#/{link.name}"
          class="relative after:absolute after:-bottom-1 after:left-0 after:h-px after:bg-current after:transition-all after:duration-300 hover:after:w-full"
          class:after:w-full={route.name === link.name}
          class:after:w-0={route.name !== link.name}
        >
          {link.label}
        </a>
      {/each}

      {#if session.user}
        <button onclick={logOut} class="flex items-center gap-2" title="Sign out {session.user.email}">
          {#if session.user.photoURL}
            <img src={session.user.photoURL} alt="" class="h-7 w-7 rounded-full grayscale" referrerpolicy="no-referrer" />
          {/if}
          <span class="hidden text-sm text-neutral-500 sm:inline">
            {session.isAdmin ? 'admin · ' : ''}sign out
          </span>
        </button>
      {:else if session.ready}
        <button onclick={signIn}>Join</button>
      {/if}

      <button
        onclick={toggleTheme}
        aria-label={dark ? 'Switch to light mode' : 'Switch to dark mode'}
        class="rounded-full p-1 text-neutral-500 transition hover:rotate-45 hover:text-ink dark:hover:text-white"
      >
        {#if dark}
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.2">
            <path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z" />
          </svg>
        {:else}
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.2">
            <circle cx="12" cy="12" r="4" />
            <path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
          </svg>
        {/if}
      </button>
    </nav>
  </header>

  {#if route.name === 'resources'}
    <Resources />
  {:else if route.name === 'networks'}
    {#key route.name}<Networks />{/key}
  {:else}
    <Home />
  {/if}
</div>
