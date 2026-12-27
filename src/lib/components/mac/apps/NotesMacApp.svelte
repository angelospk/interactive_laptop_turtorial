<script lang="ts">
	let { onEvent }: { onEvent?: (action: string, data: Record<string, unknown>) => void } = $props();
	let text = $state('');
	function save() {
		onEvent?.('mac-note-saved', { text });
	}
</script>

<div class="flex h-full bg-[#f8f8f8] text-[#1d1d1f]" data-testid="mac-notes">
	<aside class="w-44 shrink-0 border-r border-black/10 bg-[#eeeeef] p-3">
		<p class="mb-3 text-xs font-semibold tracking-wide text-neutral-500 uppercase">Φάκελοι</p>
		<div class="rounded-lg bg-[#d6e8ff] px-3 py-2 text-sm font-semibold">📝 Όλες οι σημειώσεις</div>
		<div class="mt-2 px-3 py-2 text-sm text-neutral-600">📌 Σημαντικά</div>
	</aside>
	<section class="flex flex-1 flex-col">
		<div class="border-b border-black/10 bg-white px-5 py-3 text-sm font-semibold">
			Νέα σημείωση
		</div>
		<textarea
			bind:value={text}
			onblur={save}
			aria-label="Κείμενο σημείωσης"
			placeholder="Γράψε τη σημείωσή σου…"
			class="flex-1 resize-none bg-white p-6 text-lg leading-relaxed outline-none"
		></textarea>
	</section>
</div>
