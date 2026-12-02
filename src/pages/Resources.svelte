<script>
  import { onMount } from 'svelte'
  import {
    collection,
    query,
    orderBy,
    onSnapshot,
    addDoc,
    deleteDoc,
    doc,
    serverTimestamp,
  } from 'firebase/firestore'
  import { db } from '../lib/firebase.js'
  import { session, signIn } from '../lib/session.svelte.js'

  const TYPES = ['event', 'competition', 'grant', 'loan', 'accelerator', 'mentorship', 'tool', 'other']

  let items = $state([])
  let loading = $state(true)
  let error = $state('')
  let search = $state('')
  let activeTag = $state('')
  let activeType = $state('')
  let showForm = $state(false)

  let form = $state(blank())
  let saving = $state(false)
  let formError = $state('')

  function blank() {
    return { title: '', url: '', type: 'event', description: '', tags: '', date: '', location: '' }
  }

  onMount(() =>
    onSnapshot(
      query(collection(db, 'resources'), orderBy('createdAt', 'desc')),
      (snap) => {
        items = snap.docs.map((d) => ({ id: d.id, ...d.data() }))
        loading = false
      },
      (e) => {
        error = e.message
        loading = false
      }
    )
  )

  const allTags = $derived([...new Set(items.flatMap((i) => i.tags || []))].sort())

  const visible = $derived(
    items.filter((i) => {
      if (activeType && i.type !== activeType) return false
      if (activeTag && !(i.tags || []).includes(activeTag)) return false
      if (search) {
        const hay = `${i.title} ${i.description} ${(i.tags || []).join(' ')} ${i.location || ''}`.toLowerCase()
        if (!hay.includes(search.toLowerCase())) return false
      }
      return true
    })
  )

  const host = (url) => {
    try {
      return new URL(url).hostname.replace(/^www\./, '')
    } catch {
      return url
    }
  }

  const fmtDate = (d) =>
    d ? new Date(d + 'T00:00:00').toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' }) : ''

  async function submit(e) {
    e.preventDefault()
    formError = ''
    const url = form.url.trim()
    if (!/^https?:\/\/\S+$/.test(url)) return (formError = 'Link must start with http:// or https://')
    const tags = [
      ...new Set(
        form.tags
          .split(',')
          .map((t) => t.trim().toLowerCase().replace(/^#/, ''))
          .filter(Boolean)
      ),
    ].slice(0, 8)

    saving = true
    try {
      await addDoc(collection(db, 'resources'), {
        title: form.title.trim(),
        url,
        type: form.type,
        description: form.description.trim(),
        tags,
        date: form.date || '',
        location: form.location.trim(),
        createdBy: session.user.uid,
        createdByName: session.user.displayName || 'Anonymous',
        createdAt: serverTimestamp(),
      })
      form = blank()
      showForm = false
    } catch (err) {
      formError = err.message
    } finally {
      saving = false
    }
  }

  async function remove(item) {
    if (!confirm(`Delete "${item.title}"?`)) return
    try {
      await deleteDoc(doc(db, 'resources', item.id))
    } catch (err) {
      alert(err.message)
    }
  }

  const canDelete = (i) => session.isAdmin || (session.user && i.createdBy === session.user.uid)
  const input =
    'w-full border-b border-neutral-300 bg-transparent py-2 outline-none transition focus:border-ink dark:border-neutral-700 dark:focus:border-white'
</script>

<main class="mx-auto w-full max-w-2xl flex-1 py-20 sm:py-32">
  <div class="flex flex-wrap items-end justify-between gap-4">
    <h1 class="anaglyph text-5xl font-bold tracking-tight sm:text-7xl">resources</h1>
    {#if session.user}
      <button
        onclick={() => (showForm = !showForm)}
        class="border border-ink px-4 py-2 text-sm uppercase tracking-widest transition hover:bg-ink hover:text-paper dark:border-neutral-200 dark:hover:bg-neutral-200 dark:hover:text-night"
      >
        {showForm ? 'Close' : '+ Add resource'}
      </button>
    {:else if session.ready}
      <button onclick={signIn} class="text-sm uppercase tracking-widest underline underline-offset-4">
        Sign in to contribute
      </button>
    {/if}
  </div>
  <p class="mt-6 max-w-md leading-relaxed text-neutral-600 dark:text-neutral-400">
    Funding, competitions, and events for future founders, added by the community.
  </p>

  {#if showForm && session.user}
    <form onsubmit={submit} class="mt-16 grid gap-8 border border-neutral-200 p-8 dark:border-neutral-800 sm:grid-cols-2 sm:p-10">
      <label class="sm:col-span-2">
        <span class="text-xs uppercase tracking-widest text-neutral-500">Title</span>
        <input class={input} bind:value={form.title} required maxlength="120" />
      </label>
      <label class="sm:col-span-2">
        <span class="text-xs uppercase tracking-widest text-neutral-500">Link</span>
        <input class={input} type="url" bind:value={form.url} required maxlength="500" placeholder="https://" />
      </label>
      <label>
        <span class="text-xs uppercase tracking-widest text-neutral-500">Type</span>
        <select class={input} bind:value={form.type}>
          {#each TYPES as t}<option value={t}>{t}</option>{/each}
        </select>
      </label>
      <label>
        <span class="text-xs uppercase tracking-widest text-neutral-500">Tags (comma separated)</span>
        <input class={input} bind:value={form.tags} placeholder="students, pitch, texas" />
      </label>
      <label>
        <span class="text-xs uppercase tracking-widest text-neutral-500">Date / deadline (optional)</span>
        <input class={input} type="date" bind:value={form.date} />
      </label>
      <label>
        <span class="text-xs uppercase tracking-widest text-neutral-500">Location (optional)</span>
        <input class={input} bind:value={form.location} maxlength="100" placeholder="Online, Austin TX…" />
      </label>
      <label class="sm:col-span-2">
        <span class="text-xs uppercase tracking-widest text-neutral-500">Description</span>
        <textarea class={input} rows="3" bind:value={form.description} required maxlength="1000"></textarea>
      </label>
      {#if formError}<p class="text-sm text-red-600 sm:col-span-2">{formError}</p>{/if}
      <button
        disabled={saving}
        class="bg-ink px-5 py-3 text-sm uppercase tracking-widest text-paper transition hover:opacity-80 disabled:opacity-50 dark:bg-neutral-100 dark:text-night sm:col-span-2"
      >
        {saving ? 'Posting…' : 'Post resource'}
      </button>
    </form>
  {/if}

  <!-- Filters -->
  <div class="mt-20 space-y-6">
    <input class={input} bind:value={search} placeholder="Search resources…" />
    <div class="flex flex-wrap gap-3 pt-2 text-sm">
      <button class="chip" class:on={!activeType} onclick={() => (activeType = '')}>all</button>
      {#each TYPES as t}
        <button class="chip" class:on={activeType === t} onclick={() => (activeType = activeType === t ? '' : t)}>{t}</button>
      {/each}
    </div>
    {#if allTags.length}
      <div class="flex flex-wrap gap-x-4 gap-y-2 text-sm text-neutral-500">
        {#each allTags as tag}
          <button
            class="transition hover:text-ink dark:hover:text-white"
            class:font-bold={activeTag === tag}
            class:text-ink={activeTag === tag}
            onclick={() => (activeTag = activeTag === tag ? '' : tag)}>#{tag}</button
          >
        {/each}
      </div>
    {/if}
  </div>

  <!-- Feed -->
  <ul class="mt-14 divide-y divide-neutral-200 border-t border-neutral-200 dark:divide-neutral-800 dark:border-neutral-800">
    {#if loading}
      <li class="py-16 text-neutral-500">Loading…</li>
    {:else if error}
      <li class="py-16 text-red-600">{error}</li>
    {:else if !visible.length}
      <li class="py-16 text-neutral-500">Nothing here yet.</li>
    {/if}

    {#each visible as item (item.id)}
      <li class="group py-12 sm:py-14">
        <div class="flex flex-wrap items-center gap-x-5 gap-y-1 text-xs uppercase tracking-[0.2em] text-neutral-500">
          <span class="font-bold text-ink dark:text-neutral-200">{item.type}</span>
          {#if item.date}<span>{fmtDate(item.date)}</span>{/if}
          {#if item.location}<span>{item.location}</span>{/if}
        </div>
        <a href={item.url} target="_blank" rel="noopener noreferrer" class="mt-4 block">
          <h2 class="anaglyph text-2xl font-bold leading-tight sm:text-3xl">
            {item.title} <span class="text-lg font-normal text-neutral-400">↗</span>
          </h2>
          <p class="mt-2 text-sm text-neutral-500">{host(item.url)}</p>
        </a>
        <p class="mt-5 max-w-xl leading-loose text-neutral-700 dark:text-neutral-300">{item.description}</p>
        <div class="mt-6 flex flex-wrap items-center gap-x-4 gap-y-2 text-sm text-neutral-500">
          {#each item.tags || [] as tag}
            <button class="hover:text-ink dark:hover:text-white" onclick={() => (activeTag = tag)}>#{tag}</button>
          {/each}
          <span class="ml-auto text-xs">by {item.createdByName || 'BizRoots'}</span>
          {#if canDelete(item)}
            <button class="text-xs text-red-600 hover:underline" onclick={() => remove(item)}>delete</button>
          {/if}
        </div>
      </li>
    {/each}
  </ul>
</main>

<style>
  .chip {
    border: 1px solid currentColor;
    padding: 0.2rem 0.75rem;
    opacity: 0.55;
    transition: opacity 0.2s;
  }
  .chip:hover,
  .chip.on {
    opacity: 1;
  }
  .chip.on {
    font-weight: 700;
  }
</style>
