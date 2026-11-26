<script lang="ts">
	import NoteCardSkeleton from './NoteCardSkeleton.svelte';
</script>

<div class="notes-grid mt-4 mb-17" aria-label="Loading notes" role="status">
	<span class="sr-only">Loading notes</span>
	<NoteCardSkeleton count={8} />
</div>

<style>
	.notes-grid {
		display: grid;
		grid-template-columns: repeat(auto-fit, minmax(15em, 1fr));
		gap: 20px;
	}
</style>
