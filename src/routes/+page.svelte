<script lang="ts">
	// Imports
	import { browser } from '$app/environment';
	import { onMount } from 'svelte';
	import type { note } from './types';
	import { notesStore } from '$lib/stores/store.svelte';
	import Note from './components/note.svelte';
	import NoteListSkeleton from './components/NoteListSkeleton.svelte';
	import { getFilteredAndSortedNotes } from '$lib/utils/getFilteredAndSortedNotes';

	let { data } = $props();

	function sortNotes(notes: note[]) {
		return [...notes].sort((a, b) => {
			const dateA = new Date(a.dateUpdated || 0).getTime();
			const dateB = new Date(b.dateUpdated || 0).getTime();
			return dateB - dateA;
		});
	}

	let displayNotes = $state<note[]>(data.notesLoaded ? sortNotes((data.notes ?? []) as note[]) : []);
	let errorMessage = $state(data.notesError ?? '');
	let isLoading = $state(false);
	let hasFetched = $state(data.notesLoaded === true);

	function syncNotesFromServer(serverNotes: note[]) {
		setDisplayNotes(serverNotes);
		persistNotesInLocalStorage(displayNotes);
	}

	function persistNotesInLocalStorage(notes: note[]) {
		for (const note of notes) {
			localStorage.setItem(`note:${note.slug}`, JSON.stringify(note));
		}
	}

	function readNotesFromLocalStorage() {
		if (!browser) return [] as note[];
		const tempNotes: note[] = [];
		for (let i = 0; i < localStorage.length; i++) {
			const key = localStorage.key(i);
			if (!key?.startsWith('note:')) continue;
			const encodedData = localStorage.getItem(key);
			if (!encodedData) continue;
			try {
				const decodedString = atob(encodedData);
				tempNotes.push(JSON.parse(decodedString));
			} catch {
				try {
					tempNotes.push(JSON.parse(encodedData));
				} catch {
					continue;
				}
			}
		}
		return sortNotes(tempNotes);
	}

	function setDisplayNotes(notes: note[]) {
		const sorted = sortNotes(notes);
		displayNotes = sorted;
		notesStore.value = sorted;
	}

	async function getNotesFromLocalStorage() {
		const localNotes = readNotesFromLocalStorage();
		if (localNotes.length > 0 && displayNotes.length === 0) {
			setDisplayNotes(localNotes);
		}
	}

	async function refreshNotes() {
		isLoading = true;
		errorMessage = '';
		try {
			const response = await fetch('/', {
				method: 'GET',
				headers: { 'Content-Type': 'application/json' }
			});
			const result = await response.json();

			if (result.status === 401) {
				errorMessage = 'You are not logged in. Please login to continue.';
				setDisplayNotes([]);
				hasFetched = true;
				return;
			}
			if (result.status !== 200) {
				errorMessage = result.message || 'Failed to load notes.';
				return;
			}

			if (Array.isArray(result.data)) {
				const serverSlugs = new Set(result.data.map((note: note) => note.slug));
				for (let i = localStorage.length - 1; i >= 0; i--) {
					const key = localStorage.key(i);
					if (key?.startsWith('note:') && !serverSlugs.has(key.slice(5))) {
						localStorage.removeItem(key);
					}
				}
				syncNotesFromServer(result.data as note[]);
			}
			hasFetched = true;
		} catch {
			if (displayNotes.length === 0) {
				errorMessage = 'Failed to load notes.';
			}
		} finally {
			isLoading = false;
		}
	}

	$effect(() => {
		if (data.notesLoaded) {
			setDisplayNotes((data.notes ?? []) as note[]);
			errorMessage = data.notesError ?? '';
			hasFetched = true;
		} else if (data.notesError) {
			errorMessage = data.notesError;
		}
	});

	onMount(() => {
		if (!data.session) return;
		if (data.notesLoaded) {
			persistNotesInLocalStorage(displayNotes);
			return;
		}
		const localNotes = readNotesFromLocalStorage();
		if (localNotes.length > 0) {
			setDisplayNotes(localNotes);
		}
		refreshNotes();
	});
</script>

<div class="main">
	<div class="notes overflow-y-scroll p-3" aria-busy={isLoading}>
		{#if data.session}
			{#if displayNotes.length > 0}
				<div class="notes-grid mt-4 mb-17">
					{#each getFilteredAndSortedNotes({ value: displayNotes }) as note}
						<Note {note} auth={data.session} />
					{/each}
				</div>
			{:else if isLoading || !hasFetched}
				<NoteListSkeleton />
			{:else if errorMessage}
				<div class="flex min-h-[40vh] flex-col items-center justify-center gap-3 text-center">
					<p class="errorMessage">{errorMessage}</p>
					<button class="btn btn-primary btn-sm" onclick={refreshNotes}>Retry</button>
				</div>
			{:else}
				<div class="flex min-h-[40vh] items-center justify-center">
					<p class="text-base-content/70">No notes found.</p>
				</div>
			{/if}
		{/if}
	</div>
</div>

<style>
	.main {
		height: calc(100vh - 65px);
	}
	.notes {
		height: 100%;
	}
	.notes-grid {
		display: grid;
		grid-template-columns: repeat(auto-fit, minmax(15em, 1fr));
		gap: 20px;
	}
</style>
