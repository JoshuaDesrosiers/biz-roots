<script>
  import BlotterHeadline from '../lib/BlotterHeadline.svelte'
  import ChromaField from '../lib/ChromaField.svelte'
</script>

<ChromaField />

<main class="flex flex-1 flex-col items-center justify-center py-16">
  <BlotterHeadline lines={['BizRoots helps future entrepreneurs', 'dig roots in funding and networks.']} />
</main>

<footer class="text-base leading-relaxed text-neutral-600 dark:text-neutral-400 sm:text-lg">
  <p>
    <a href="#/resources" class="underline decoration-1 underline-offset-4 transition hover:text-ink dark:hover:text-white"
      >Resources</a
    > for grants, competitions, and events, shared by the community.
  </p>
  <p>
    <a href="#/networks" class="underline decoration-1 underline-offset-4 transition hover:text-ink dark:hover:text-white"
      >Networks</a
    > that connect you with founders and mentors, coming soon.
  </p>
</footer>
