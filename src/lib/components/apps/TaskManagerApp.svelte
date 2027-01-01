<script lang="ts">
	import { Activity, CircleX } from 'lucide-svelte';
	import { toast } from 'svelte-sonner';
	import { getPracticeFeedback } from '$lib/lessons/practiceFeedback';
	import { localize } from '$lib/i18n/ui';

	/**
	 * Windows «Διαχείριση εργασιών» (Task Manager), Processes tab only. The list
	 * comes from the lesson config so a lesson can mark one program as frozen
	 * («Δεν αποκρίνεται»). Semantic event: end-task { appId }.
	 */
	type Task = { id: string; name: string; status: string };

	let {
		active = true,
		config = {},
		onAction
	} = $props<{
		active?: boolean;
		config?: { goal?: string; targetTaskId?: string; taskManagerApps?: Task[] };
		onAction: (action: string, data?: Record<string, unknown>) => void;
	}>();
	const feedback = getPracticeFeedback();
	const goal = $derived(active ? config.goal : undefined);

	let ended = $state<string[]>([]);
	let selectedId = $state<string | null>(null);
	let notice = $state('');
	const tasks = $derived((config.taskManagerApps ?? []).filter((t: Task) => !ended.includes(t.id)));
	const target = $derived(goal === 'end-task' ? (config.targetTaskId ?? tasks[0]?.id) : undefined);
	const isNotResponding = (status: string) =>
		status === 'Δεν αποκρίνεται' || status === 'Not responding';
	const statusLabel = (status: string) =>
		localize(
			status,
			status === 'Δεν αποκρίνεται' ? 'Not responding' : status === 'Εκτελείται' ? 'Running' : status
		);

	function selectTask(id: string) {
		if (id === target && selectedId !== id) feedback.progress();
		selectedId = id;
	}

	function endTask() {
		const task = tasks.find((t: Task) => t.id === selectedId);
		if (!task) return;
		ended = [...ended, task.id];
		selectedId = null;
		notice = localize(`Το «${task.name}» έκλεισε.`, `"${task.name}" was closed.`);
		onAction('end-task', { appId: task.id });
		toast.success(localize(`Το «${task.name}» τερματίστηκε`, `"${task.name}" was ended`));
	}
</script>

<div class="flex h-full flex-col bg-white text-base text-slate-900">
	<div
		class="flex shrink-0 flex-wrap items-center justify-between gap-2 border-b border-slate-300 bg-[#f3f3f3] px-4 py-2"
	>
		<h3 class="flex items-center gap-2 text-lg font-semibold">
			<Activity class="h-5 w-5 text-[#0067c0]" />
			{localize('Διεργασίες', 'Processes')}
		</h3>
		<button
			type="button"
			disabled={!selectedId}
			data-coach={target && target === selectedId
				? localize('Πατήστε «Τερματισμός εργασίας».', 'Press End task.')
				: undefined}
			onclick={endTask}
			class="flex min-h-11 items-center gap-2 rounded-md border border-slate-400 bg-white px-4 font-medium hover:bg-slate-100 focus-visible:ring-2 focus-visible:ring-[#0067c0] focus-visible:outline-none disabled:cursor-not-allowed disabled:border-slate-300 disabled:text-slate-500"
		>
			<CircleX class="h-5 w-5" />
			{localize('Τερματισμός εργασίας', 'End task')}
		</button>
	</div>
	<div class="min-h-0 flex-1 overflow-y-auto">
		<table class="w-full" role="grid" aria-label={localize('Ανοιχτά προγράμματα', 'Open programs')}>
			<thead>
				<tr class="border-b border-slate-300 text-left text-sm text-slate-700">
					<th class="px-4 py-2 font-normal" scope="col">{localize('Όνομα', 'Name')}</th>
					<th class="px-4 py-2 font-normal" scope="col">{localize('Κατάσταση', 'Status')}</th>
				</tr>
			</thead>
			<tbody>
				{#each tasks as task (task.id)}
					<tr
						class="h-12 cursor-pointer border-b border-slate-200 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-[#0067c0] {selectedId ===
						task.id
							? 'bg-[#cce8ff]'
							: 'hover:bg-[#e5f3ff]'}"
						aria-selected={selectedId === task.id}
						tabindex="0"
						data-coach={task.id === target && selectedId !== target
							? localize(
									'Επιλέξτε το πρόγραμμα που δεν αποκρίνεται.',
									'Select the unresponsive program.'
								)
							: undefined}
						onclick={() => selectTask(task.id)}
						onkeydown={(e) => {
							if (e.key !== 'Enter' && e.key !== ' ') return;
							e.preventDefault();
							selectTask(task.id);
						}}
					>
						<td class="px-2 py-2 [overflow-wrap:break-word] first:pl-4">{task.name}</td>
						<td
							class="px-4 py-2 {isNotResponding(task.status)
								? 'font-semibold text-red-700'
								: 'text-slate-700'}">{statusLabel(task.status)}</td
						>
					</tr>
				{:else}
					<tr>
						<td colspan="2" class="px-4 py-8 text-center text-slate-700">
							{localize('Δεν υπάρχουν ανοιχτά προγράμματα.', 'There are no open programs.')}
						</td>
					</tr>
				{/each}
			</tbody>
		</table>
	</div>
	<p class="shrink-0 border-t border-slate-300 bg-[#f3f3f3] px-4 py-2" role="status">
		{selectedId
			? localize(
					'Πατήστε «Τερματισμός εργασίας» για να κλείσει το πρόγραμμα.',
					'Press "End task" to close the program.'
				)
			: notice ||
				localize('Επιλέξτε ένα πρόγραμμα από τη λίστα.', 'Select a program from the list.')}
	</p>
</div>
