<script lang="ts">
	import { onMount, onDestroy } from 'svelte';
	import type { note } from '../../types';
	import { page } from '$app/stores';
	import Tiptap from '../../components/tiptap.svelte';
	import Excalidraw from '../../components/Excalidraw.svelte';
	import { toTitleCase } from '$lib/utils/toTitleCase';

	let { data } = $props();

	let errorMessage: string = $state('');
	let noteData = $state<Partial<note> | null>(null);
	let slug: string = $state('');
	let isContentLoading: boolean = $state(true);

	function formatDate(value: string): string {
		if (!value) return '';
		const d = new Date(value);
		if (isNaN(d.getTime())) return value;
		return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
	}

	function initFromSSR() {
		const ssr = data as { status?: number; message?: string; data?: Partial<note>[] };
		if (ssr?.status === 200 && ssr?.data?.[0]) {
			noteData = { ...ssr.data[0] };
			errorMessage = '';
			return;
		}
		if (ssr?.status) {
			switch (ssr.status) {
				case 401:
					errorMessage = 'You must be logged in to view this note.';
					break;
				case 403:
					errorMessage =
						"You aren't the owner of this note. You do not have permission to view it.";
					break;
				default:
					errorMessage = ssr.message || 'Note not found or an unexpected error occurred.';
					break;
			}
		}
	}

	async function getContentFromServer() {
		try {
			const request = await fetch(`/${slug}?mode=content`, {
				method: 'GET',
				headers: { 'Content-Type': 'application/json' }
			});
			const result = await request.json();
			if (result.status != 200) {
				if (!noteData) {
					switch (result.status) {
						case 401:
							errorMessage = 'You must be logged in to view this note.';
							break;
						case 403:
							errorMessage =
								"You aren't the owner of this note. You do not have permission to view it.";
							break;
						default:
							errorMessage = result.message || 'Note not found or an unexpected error occurred.';
							break;
					}
				}
				return;
			}

			const content = result.data?.[0]?.content;
			if (noteData) {
				noteData = { ...noteData, content };
			} else {
				noteData = { ...result.data[0] };
			}
		} catch (e) {
			if (!noteData) {
				errorMessage = 'Failed to load note content.';
			}
		} finally {
			isContentLoading = false;
		}
	}

	function getNoteFromLocalStorage(currentSlug: string) {
		const storedNote = localStorage.getItem(`note:${currentSlug}`);
		if (!storedNote) return;
		try {
			const localNote = JSON.parse(storedNote);
			noteData = { ...localNote };
			isContentLoading = false;
		} catch (e) {
			errorMessage = 'Failed to load note from local storage.';
		}
	}

	let lastScrollTop = 0;
	let scrollEl = $state<HTMLElement>();

	initFromSSR();

	const pageTitle = $derived(
		noteData?.title ? `${noteData.title} - Cnotes` : 'Shared Note - Cnotes'
	);
	const pageDescription = $derived.by(() => {
		if (!noteData) return 'Shared note on Cnotes.';
		const bits = [
			noteData.topic ? `Topic: ${noteData.topic}` : null,
			noteData.academicLevel ? `Level: ${noteData.academicLevel}` : null,
			noteData.year ? `${noteData.year}` : null,
			noteData.language ? `${noteData.language}` : null
		].filter(Boolean);
		return bits.length
			? bits.join(' · ')
			: `Shared note on Cnotes: ${noteData.title ?? 'Untitled'}`;
	});
	const pageUrl = $derived($page.url.href);

	onMount(async () => {
		slug = $page.url.pathname.split('/sharing')[0].split('/')[1];
		if (!noteData) {
			getNoteFromLocalStorage(slug);
		}
		await getContentFromServer();
	});
	$effect(() => {
		if (!scrollEl) return;
		const handler = () => {
			const st = scrollEl.scrollTop;
			if (st <= 0) {
				document.body.classList.remove('navbar-hidden');
				scrollEl.style.height = 'calc(100vh - 65px)';
				scrollEl.style.marginTop = '65px';
				const drawer = scrollEl.closest('.drawer') as HTMLElement | null;
				if (drawer) drawer.style.height = 'calc(100vh - 65px)';
			} else if (st > lastScrollTop + 10) {
				document.body.classList.add('navbar-hidden');
				scrollEl.style.height = '100vh';
				scrollEl.style.marginTop = '0px';
				const drawer = scrollEl.closest('.drawer') as HTMLElement | null;
				if (drawer) drawer.style.height = '100vh';
			} else if (st < lastScrollTop - 10) {
				document.body.classList.remove('navbar-hidden');
				scrollEl.style.height = 'calc(100vh - 65px)';
				scrollEl.style.marginTop = '65px';
				const drawer = scrollEl.closest('.drawer') as HTMLElement | null;
				if (drawer) drawer.style.height = 'calc(100vh - 65px)';
			}
			lastScrollTop = st;
		};
		scrollEl.addEventListener('scroll', handler);
		return () => scrollEl.removeEventListener('scroll', handler);
	});
	onDestroy(() => {
		if (typeof document !== 'undefined') document.body.classList.remove('navbar-hidden');
	});
</script>

<svelte:head>
	<title>{pageTitle}</title>
	<meta name="description" content={pageDescription} />
	<meta property="og:title" content={pageTitle} />
	<meta property="og:description" content={pageDescription} />
	<meta property="og:type" content="article" />
	<meta property="og:url" content={pageUrl} />
	<meta name="twitter:card" content="summary" />
	<meta name="twitter:title" content={pageTitle} />
	<meta name="twitter:description" content={pageDescription} />
	{#if noteData?.dateCreated}
		<meta property="article:published_time" content={noteData.dateCreated} />
	{/if}
	{#if noteData?.dateUpdated}
		<meta property="article:modified_time" content={noteData.dateUpdated} />
	{/if}
	{#if noteData?.topic}
		<meta property="article:section" content={noteData.topic} />
		<meta
			name="keywords"
			content={[noteData.topic, noteData.keywords].filter(Boolean).join(', ')}
		/>
	{:else if noteData?.keywords}
		<meta name="keywords" content={noteData.keywords} />
	{/if}
</svelte:head>

{#if errorMessage && !noteData}
	<div class="reader error-state">
		<p class="error-message">{errorMessage}</p>
		<a class="btn btn-primary btn-sm" href="/">Go home</a>
	</div>
{:else if noteData}
	<div class="drawer drawer-end h-full">
		<input id="reader-drawer" type="checkbox" class="drawer-toggle" />
		<div class="drawer-content h-full">
			<div
				class="reader h-full overflow-y-auto"
				bind:this={scrollEl}
				style="view-transition-name: note-card-{slug}"
			>
				<div class="body">
					{#if isContentLoading && !noteData.content}
						<div role="status" aria-label="Loading note content">
							<span class="sr-only">Loading note content</span>
							<div class="skeleton" style="width: 100%; height: 1rem; margin-bottom: 0.5rem;"></div>
							<div class="skeleton" style="width: 92%; height: 1rem; margin-bottom: 0.5rem;"></div>
							<div class="skeleton" style="width: 96%; height: 1rem; margin-bottom: 0.5rem;"></div>
							<div class="skeleton" style="width: 88%; height: 1rem; margin-bottom: 1.5rem;"></div>
							<div class="skeleton" style="width: 100%; height: 12rem;"></div>
						</div>
					{:else if noteData.type === 'text'}
						<Tiptap content={noteData.content ?? ''} editable={false} />
					{:else if noteData.type === 'diagram'}
						<div class="diagram-wrap">
							<Excalidraw theme="dark" content={noteData.content ?? ''} viewModeEnabled={true} />
						</div>
					{/if}
				</div>
			</div>
		</div>
		<div class="drawer-side z-50">
			<label for="reader-drawer" class="drawer-overlay"></label>
			<div class="bg-base-200 flex min-h-full w-80 flex-col gap-3 p-4">
				<h2 class="text-lg font-bold">Metadata</h2>
				<div class="grid grid-cols-2 gap-2">
					{#if noteData.academicLevel}
						<span class="tag accent">
							{!isNaN(Number(noteData.academicLevel)) &&
							String(noteData.academicLevel).trim() !== ''
								? `${noteData.academicLevel}th grade`
								: noteData.academicLevel}
						</span>
					{/if}
					{#if noteData.topic}
						<span class="tag muted">{noteData.topic}</span>
					{/if}
					{#if noteData.visibility}
						<span class="tag {noteData.visibility === 'public' ? 'info' : 'muted'}">
							{noteData.visibility.charAt(0).toUpperCase() + noteData.visibility.slice(1)}
						</span>
					{/if}
					{#if noteData.dateUpdated}
						<span class="tag muted">Updated {formatDate(noteData.dateUpdated)}</span>
					{/if}
					{#if noteData.dateCreated}
						<span class="tag muted">Created {formatDate(noteData.dateCreated)}</span>
					{/if}
					{#if noteData.language}
						<span class="tag muted">{toTitleCase('language')}: {noteData.language}</span>
					{/if}
					{#if noteData.keywords}
						<span class="tag muted">Keywords: {noteData.keywords}</span>
					{/if}
					{#if noteData.year}
						<span class="tag muted">Year: {noteData.year}</span>
					{/if}
				</div>
			</div>
		</div>
	</div>
{:else}
	<div class="reader">
		<p class="loading-note">Loading Note</p>
	</div>
{/if}

<style>
	.drawer {
		height: calc(100vh - 65px);
	}
	:global(body.navbar-hidden) .drawer {
		height: 100vh;
	}
	.reader {
		--muted: color-mix(in srgb, var(--color-base-content) 60%, transparent);
		width: 100%;
		max-width: 100%;
		margin: 65px 0 0 0;
		padding: 0 8px 24px;
		height: calc(100vh - 65px);
		overflow-y: auto;
	}
	:global(body.navbar-hidden) .reader {
		height: 100vh;
	}
	.reader .body {
		font-size: 1.1rem;
		line-height: 1.85;
		padding-left: 4vw;
		padding-right: 4vw;
	}
	.reader .body :global(img) {
		max-width: 100%;
		height: auto;
	}
	.tag {
		font-size: 0.7rem;
		padding: 2px 8px;
		border-radius: 4px;
		background: var(--color-base-200);
		color: var(--color-base-content);
		border: 1px solid var(--color-base-300);
	}
	.tag.accent {
		background: color-mix(in srgb, var(--color-primary) 15%, transparent);
		color: var(--color-primary);
		border-color: color-mix(in srgb, var(--color-primary) 30%, transparent);
	}
	.tag.muted {
		background: var(--color-base-200);
		color: var(--muted);
		border-color: var(--color-base-300);
	}
	.tag.info {
		background: color-mix(in srgb, var(--color-secondary) 15%, transparent);
		color: var(--color-secondary);
		border-color: color-mix(in srgb, var(--color-secondary) 30%, transparent);
	}
	.skeleton {
		background: linear-gradient(
			90deg,
			var(--color-base-200),
			var(--color-base-300),
			var(--color-base-200)
		);
		background-size: 200% 100%;
		animation: shimmer 1.4s infinite;
		border-radius: 4px;
	}
	@keyframes shimmer {
		0% {
			background-position: 200% 0;
		}
		100% {
			background-position: -200% 0;
		}
	}
	.error-state {
		display: flex;
		flex-direction: column;
		align-items: center;
		justify-content: center;
		gap: 12px;
		text-align: center;
		min-height: 40vh;
	}
	.error-message {
		color: var(--color-base-content);
	}
	.loading-note {
		text-align: center;
		color: var(--muted);
	}
	.diagram-wrap {
		min-height: 400px;
		height: calc(100vh - 65px);
	}
	.diagram-wrap :global(.root) {
		min-height: 400px;
	}
	.reader :global(.editor-container) {
		box-shadow: none;
		height: auto;
		min-height: 0;
	}
	.reader :global(.editor) {
		border: none;
		padding: 0.5rem;
		overflow: visible;
		height: auto;
	}
	.reader :global(.tiptap) {
		font-size: 1.1rem;
		line-height: 1.85;
	}
	.reader :global(.tiptap p) {
		margin: 0 0 14px;
	}
	.reader :global(.tiptap img) {
		max-width: 100%;
		height: auto;
	}
	a:focus-visible {
		outline: 2px solid var(--color-primary);
		outline-offset: 2px;
	}
	@media (max-width: 800px) {
		.reader .body {
			font-size: 1rem;
			padding-left: 0;
			padding-right: 0;
		}
	}
	@media (max-width: 600px) {
		.diagram-wrap {
			height: calc(100vh - 65px);
			min-height: 300px;
		}
	}
</style>
