<script>
  import BlotterHeadline from '../lib/BlotterHeadline.svelte'
  import ChromaField from '../lib/ChromaField.svelte'
</script>

<ChromaField />

<main class="flex flex-1 flex-col items-center justify-center gap-2 py-16 text-center">
  <BlotterHeadline lines={['networks']} effect="liquid" scale={2.6} />
  <BlotterHeadline lines={['under construction']} scale={0.8} />
  <p class="mt-6 max-w-md text-neutral-600 dark:text-neutral-400">
    A place to meet founders, mentors, and operators is on its way. Meanwhile, dig into the
    <a href="#/resources" class="underline underline-offset-4">resources</a>.
  </p>
</main>
