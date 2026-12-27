<script lang="ts">
	import Folder from '@lucide/svelte/icons/folder';
	import { MacState } from '../macState.svelte';

	/**
	 * Notes: folders, the list, and the page. The text lives in the machine state,
	 * so a note survives minimizing the window or switching to another app.
	 */
	let { onEvent, machine = new MacState() } = $props<{
		onEvent?: (action: string, data: Record<string, unknown>) => void;
		machine?: MacState;
	}>();

	// Notes has no title field: the first line of the text is the title.
	const lines = $derived(
		machine.noteText
			.split('\n')
			.map((l: string) => l.trim())
			.filter(Boolean)
	);

	function save() {
		onEvent?.('mac-note-saved', { text: machine.noteText });
	}
</script>

<div class="@container h-full text-[13px] text-[#1d1d1f]" data-testid="mac-notes">
	<div class="flex h-full">
		<div class="w-44 shrink-0 border-r border-black/10 bg-[#ebebee] p-2">
			<p class="px-2 py-1 text-[11px] font-semibold text-neutral-500">Στο Mac μου</p>
			<p class="flex min-h-8 items-center gap-2 rounded-[6px] bg-black/10 px-2 font-medium">
				<Folder class="h-4 w-4 shrink-0 text-[#b98500]" aria-hidden="true" />
				<span class="truncate">Σημειώσεις</span>
				<span class="ml-auto text-neutral-500">1</span>
			</p>
		</div>
		<div class="hidden w-52 shrink-0 border-r border-black/10 bg-white p-2 @2xl:block">
			<p class="px-2 py-1 text-[11px] font-semibold text-neutral-500">Σήμερα</p>
			<div class="rounded-[8px] bg-[#ffe08a] px-3 py-2">
				<p class="truncate font-semibold">{lines[0] ?? 'Νέα σημείωση'}</p>
				<p class="truncate text-neutral-700">{lines[1] ?? 'Χωρίς άλλο κείμενο'}</p>
			</div>
		</div>
		<textarea
			bind:value={machine.noteText}
			onblur={save}
			aria-label="Κείμενο σημείωσης"
			placeholder="Γράψε τη σημείωσή σου…"
			class="min-w-0 flex-1 resize-none border-0 bg-white p-6 text-lg leading-relaxed caret-[#b98500] outline-none select-text focus:ring-0"
		></textarea>
	</div>
</div>
