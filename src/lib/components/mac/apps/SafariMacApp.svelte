<script lang="ts">
	let { onEvent }: { onEvent?: (action: string, data: Record<string, unknown>) => void } = $props();
	let address = $state('https://www.apple.com');
	let submitted = $state(false);
	function go() {
		submitted = true;
		onEvent?.('mac-browser-opened', { url: address });
	}
</script>

<div class="flex h-full flex-col bg-[#f5f5f7] text-[#1d1d1f]" data-testid="mac-safari">
	<div class="flex items-center gap-2 border-b border-black/10 bg-[#e8e8ed] px-3 py-2">
		<button class="rounded-md px-2 text-lg" aria-label="Πίσω">‹</button>
		<button class="rounded-md px-2 text-lg" aria-label="Μπροστά">›</button>
		<form
			class="flex flex-1"
			onsubmit={(e) => {
				e.preventDefault();
				go();
			}}
		>
			<input
				bind:value={address}
				aria-label="Διεύθυνση ιστοσελίδας"
				class="w-full rounded-lg border border-black/10 bg-white px-3 py-1.5 text-sm shadow-inner focus:ring-2 focus:ring-blue-400 focus:outline-none"
			/>
		</form>
		<button onclick={go} class="rounded-lg bg-white px-3 py-1.5 text-sm font-semibold shadow-sm"
			>Μετάβαση</button
		>
	</div>
	<div
		class="flex items-center gap-5 border-b border-black/5 bg-[#f8f8fa] px-4 py-2 text-xs text-neutral-500"
	>
		<span>Αγαπημένα</span><span>Ανάγνωση</span><span>Ιστορικό</span>
	</div>
	<div class="flex flex-1 items-center justify-center p-8 text-center">
		<div class="max-w-md">
			<div
				class="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-sky-400 to-blue-700 text-3xl text-white shadow-lg"
			>
				🧭
			</div>
			<h2 class="text-2xl font-semibold">Safari</h2>
			<p class="mt-2 text-sm text-neutral-500">
				Πληκτρολόγησε μια διεύθυνση και πάτησε «Μετάβαση».
			</p>
			{#if submitted}<p class="mt-4 rounded-lg bg-white px-4 py-3 text-sm shadow" role="status">
					Άνοιξε: {address}
				</p>{/if}
		</div>
	</div>
</div>
