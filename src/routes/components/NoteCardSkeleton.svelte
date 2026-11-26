<script lang="ts">
	let { count = 1 }: { count?: number } = $props();
</script>

{#each Array.from({ length: count }) as _, i (i)}
	<div class="card border-base-content bg-base-300 border shadow-xl" aria-hidden="true">
		<div class="card-body gap-3 p-3">
			<div class="skeleton h-6 w-3/4"></div>
			<div class="flex flex-wrap gap-2">
				<div class="skeleton h-5 w-20 rounded-full"></div>
				<div class="skeleton h-5 w-16 rounded-full"></div>
				<div class="skeleton h-5 w-20 rounded-full"></div>
			</div>
			<div class="skeleton h-4 w-24 rounded-full"></div>
		</div>
	</div>
{/each}
