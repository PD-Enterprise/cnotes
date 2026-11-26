<script lang="ts">
	import { createElement } from 'react';
	import { createRoot } from 'react-dom/client';
	import type {
		ExcalidrawProps,
		ExcalidrawInitialDataState
	} from '@excalidraw/excalidraw/types/types';
	import { showToast } from '$lib/utils/svelteToastsUtil';

	let rootEl: HTMLElement;
	let props = $props();
	let content = props.content || '{"elements": [], "files": {}}';
	let initialData: ExcalidrawInitialDataState;
	let isExcalidrawEditorLoaded = $state(false);

	try {
		const parsedContent = JSON.parse(content);
		if ((parsedContent && parsedContent.elements) || parsedContent.files) {
			initialData = parsedContent;
		} else {
			initialData = { elements: [], appState: {} };
		}
	} catch (error) {
		console.error('Failed to parse Excalidraw content JSON: ', error);
		showToast('Error parsing editor data.', 'error');
		initialData = { elements: [], appState: {} };
	}

	$effect(() => {
		const root = createRoot(rootEl);

		const excalidrawProps: ExcalidrawProps = {
			...props,
			initialData
		};

		import('@excalidraw/excalidraw').then(({ Excalidraw, WelcomeScreen, MainMenu }) => {
			const welcome = createElement(WelcomeScreen, { key: 'WelcomeScreen' });
			const menu = createElement(MainMenu, { key: 'MainMenu' }, [
				createElement(MainMenu.DefaultItems.LoadScene, { key: 'LoadScene' }),
				createElement(MainMenu.DefaultItems.SaveAsImage, { key: 'SaveAsImage' }),
				createElement(MainMenu.DefaultItems.Export, { key: 'Export' }),
				createElement(MainMenu.Separator, { key: 'Separator1' }),
				createElement(MainMenu.DefaultItems.ChangeCanvasBackground, {
					key: 'ChangeCanvasBackground'
				})
			]);
			const excalidraw = createElement(Excalidraw, excalidrawProps, [welcome, menu]);
			isExcalidrawEditorLoaded = true;
			root.render(excalidraw);
		});

		return () => root.unmount();
	});
</script>

	{#if !isExcalidrawEditorLoaded}
		<div
			class="bg-base-200 flex h-full min-h-[320px] flex-col items-center justify-center gap-3"
			role="status"
			aria-label="Loading diagram editor"
		>
			<span class="loading loading-spinner loading-lg text-primary"></span>
			<p class="text-base-content/70">Loading Excalidraw...</p>
		</div>
	{/if}

<div bind:this={rootEl} class="root"></div>

<style>
	.root {
		height: 100%;
	}
</style>
