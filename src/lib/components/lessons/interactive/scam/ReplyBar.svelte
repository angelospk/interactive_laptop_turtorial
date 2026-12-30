<script lang="ts">
	/** The empty "write a message" row of a chat. Scenery only: takes no input. */
	import { Plus, Send } from 'lucide-svelte';
	import { localize } from '$lib/i18n/ui';
</script>

<div
	class="flex items-center gap-2 border-t border-black/10 bg-white px-3 py-2 text-slate-600 select-none"
	aria-hidden="true"
>
	<Plus class="size-5 shrink-0" />
	<span class="flex-1 rounded-full border border-slate-300 px-4 py-1.5 text-base">
		{localize('Γράψτε μήνυμα…', 'Write a message…')}
	</span>
	<Send class="size-5 shrink-0" />
</div>
