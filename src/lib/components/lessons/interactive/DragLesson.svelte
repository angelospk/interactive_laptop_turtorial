<script lang="ts">
	import { toast } from 'svelte-sonner';
	import type { Lesson } from '$lib/db/schema';
	import LessonTemplate from '../LessonTemplate.svelte';
	import LessonWizard from '../LessonWizard.svelte';
	import { Button } from '$lib/components/ui/button';
	import type { WizardStep } from '$lib/wizard/types';
	import { coerceVariant, DRAG_THEMES, type DragTheme } from '$lib/lessons/gameConfig';
	import { localize } from '$lib/i18n/ui';

	let { lesson, onComplete, onBack } = $props<{
		lesson: Lesson;
		onComplete: (score: number) => void;
		onBack: () => void;
	}>();

	let config = $derived(
		(lesson.config as {
			itemCount: number;
			dropZones: number;
			theme?: string;
			instructions?: string;
		}) || { itemCount: 3, dropZones: 3, theme: 'shapes' }
	);

	const theme = $derived(coerceVariant(config.theme, DRAG_THEMES, 'shapes'));

	type DragItem = {
		id: string;
		name: string;
		color?: string;
		shapeClass?: string;
		isTriangle?: boolean;
		icon?: string;
		target?: string;
	};
	type DropZone = {
		id: string;
		name: string;
		color?: string;
		icon?: string;
		shapeClass?: string;
		isTriangle?: boolean;
	};
	type Piece = DragItem & { dropped: boolean };
	type ThemeConfig = {
		items: DragItem[];
		dropZones?: DropZone[];
		dropZoneLabel?: (name: string) => string;
	};

	// Theme Configurations
	const themes: Record<DragTheme, ThemeConfig> = {
		shapes: {
			items: [
				{
					id: 'square',
					name: localize('Τετράγωνο', 'Square'),
					color: 'bg-red-500',
					shapeClass: 'rounded-md'
				},
				{
					id: 'circle',
					name: localize('Κύκλος', 'Circle'),
					color: 'bg-blue-500',
					shapeClass: 'rounded-full'
				},
				{
					id: 'triangle',
					name: localize('Τρίγωνο', 'Triangle'),
					color: 'bg-green-500',
					isTriangle: true
				}
			],
			dropZoneLabel: (name: string) => name
		},
		recycle: {
			items: [
				{
					id: 'paper',
					name: localize('Χαρτί', 'Paper'),
					icon: '📄',
					color: 'bg-white border',
					target: 'blue-bin'
				},
				{
					id: 'plastic',
					name: localize('Πλαστικό', 'Plastic'),
					icon: '🥤',
					color: 'bg-transparent',
					target: 'blue-bin'
				},
				{
					id: 'glass',
					name: localize('Γυαλί', 'Glass'),
					icon: '🍾',
					color: 'bg-transparent',
					target: 'blue-bin'
				}, // Simplified recycling
				{
					id: 'banana',
					name: localize('Φλούδα', 'Banana peel'),
					icon: '🍌',
					color: 'bg-transparent',
					target: 'green-bin'
				},
				{
					id: 'apple',
					name: localize('Μήλο', 'Apple'),
					icon: '🍎',
					color: 'bg-transparent',
					target: 'green-bin'
				}
			],
			dropZones: [
				{
					id: 'blue-bin',
					name: localize('Ανακύκλωση', 'Recycling'),
					color: 'bg-blue-100 border-blue-500',
					icon: '♻️'
				},
				{
					id: 'green-bin',
					name: localize('Οργανικά', 'Organic'),
					color: 'bg-green-100 border-green-500',
					icon: '🗑️'
				}
			]
		},
		puzzle: {
			// Simplified puzzle logic
			items: [
				{ id: 'p1', name: '1', icon: '🧩', target: 'z1' },
				{ id: 'p2', name: '2', icon: '🧩', target: 'z2' },
				{ id: 'p3', name: '3', icon: '🧩', target: 'z3' },
				{ id: 'p4', name: '4', icon: '🧩', target: 'z4' }
			],
			dropZones: [
				{ id: 'z1', name: '1', color: 'bg-slate-100' },
				{ id: 'z2', name: '2', color: 'bg-slate-100' },
				{ id: 'z3', name: '3', color: 'bg-slate-100' },
				{ id: 'z4', name: '4', color: 'bg-slate-100' }
			]
		}
	} satisfies Record<DragTheme, unknown>;

	// The board and the theme that renders it change together, once per attempt:
	// a config update mid-game must not draw recycle bins around shape pieces.
	let boardTheme = $state<DragTheme>('shapes');
	let pieces = $state<Piece[]>([]);
	let zones = $state<DropZone[]>([]);
	let draggingItem: string | null = null;
	let area = $state<HTMLElement>();
	let wizard = $state<ReturnType<typeof LessonWizard>>();
	let wizardOpen = $state(false);

	function initGame() {
		boardTheme = theme;
		const currentTheme = themes[boardTheme];
		if (boardTheme === 'recycle') {
			pieces = currentTheme.items.map((i) => ({ ...i, dropped: false }));
			zones = currentTheme.dropZones ?? [];
		} else if (boardTheme === 'puzzle') {
			pieces = currentTheme.items.map((i) => ({ ...i, dropped: false }));
			zones = currentTheme.dropZones ?? [];
		} else {
			// Default Shapes
			pieces = currentTheme.items.map((s) => ({ ...s, dropped: false, target: s.id }));
			zones = currentTheme.items.map((s) => ({
				id: s.id,
				name: s.name,
				shapeClass: s.shapeClass,
				isTriangle: s.isTriangle
			}));
		}
	}

	initGame();

	let wizardSteps = $derived.by((): WizardStep[] => {
		const p = pieces.find((piece) => !piece.dropped);
		if (!p || !p.target) return [];
		const target = p.target;
		return [
			{
				id: 'pick',
				target: `piece-${p.id}`,
				action: 'drag',
				quiet: true,
				task: { type: 'drag-start', where: { pieceId: p.id } }
			},
			{
				id: 'drop',
				target: `zone-${target}`,
				action: 'drop',
				text: localize('Πιάστε το και αφήστε το εδώ.'),
				task: { type: 'dropped', where: { pieceId: p.id, ok: true } },
				retryOn: [{ type: 'dropped', where: { ok: false } }]
			}
		];
	});

	function handleDragStart(e: DragEvent, pieceId: string) {
		draggingItem = pieceId;
		if (e.dataTransfer) {
			e.dataTransfer.setData('text/plain', pieceId);
			e.dataTransfer.effectAllowed = 'move';
		}
		window.setTimeout(() => wizard?.report({ type: 'drag-start', pieceId }), 0);
	}

	function handleDragOver(e: DragEvent) {
		e.preventDefault();
		if (e.dataTransfer) {
			e.dataTransfer.dropEffect = 'move';
		}
	}

	function handleDrop(e: DragEvent, targetId: string) {
		e.preventDefault();
		const droppedPieceId = draggingItem;
		draggingItem = null;

		const piece = pieces.find((p) => p.id === droppedPieceId);

		if (piece && piece.target === targetId) {
			piece.dropped = true;
			wizard?.report({ type: 'dropped', pieceId: piece.id, ok: true });
			checkCompletion();
		} else {
			toast.error(localize('Λάθος θέση! Προσπάθησε ξανά.', 'Wrong place! Try again.'));
			wizard?.report({ type: 'dropped', ok: false });
		}
	}

	function checkCompletion() {
		if (pieces.every((p) => p.dropped)) {
			toast.success(localize('Μπράβο!', 'Well done!'));
			onComplete(100);
		}
	}
</script>

<LessonTemplate {lesson} {onBack}>
	<div class="relative flex min-h-[400px] flex-col gap-8 p-4" bind:this={area}>
		<div class="mb-4 flex flex-col items-center gap-3 text-center">
			<p class="text-lg text-slate-700">
				{config.instructions ||
					localize('Σύρετε τα αντικείμενα στη σωστή θέση.', 'Drag the items to the right place.')}
			</p>
			<Button variant="outline" class="min-h-12" onclick={() => (wizardOpen = true)}>
				{localize('Δείξτε μου πώς', 'Show me how')}
			</Button>
		</div>

		<div class="flex min-h-[100px] flex-wrap justify-center gap-4">
			{#each pieces as piece (piece.id)}
				{#if !piece.dropped}
					<div
						draggable="true"
						ondragstart={(e) => handleDragStart(e, piece.id)}
						data-wizard-target={`piece-${piece.id}`}
						class="h-20 w-20 {piece.color} flex cursor-grab items-center justify-center font-bold text-white shadow-md transition-transform select-none hover:scale-105"
						class:rounded-md={piece.shapeClass === 'rounded-md'}
						class:rounded-full={piece.shapeClass === 'rounded-full'}
						class:text-4xl={!!piece.icon}
						class:bg-white={!!piece.icon}
						class:border={!!piece.icon}
						style={piece.isTriangle
							? 'width: 0; height: 0; background-color: transparent; border-left: 40px solid transparent; border-right: 40px solid transparent; border-bottom: 80px solid #22c55e;' // Tailwind green-500
							: ''}
						role="button"
						tabindex="0"
						aria-label={piece.name}
					>
						{piece.isTriangle ? '' : piece.icon || piece.name}
					</div>
				{:else}
					<div class="h-20 w-20"></div>
					<!-- Placeholder -->
				{/if}
			{/each}
		</div>

		<div class="mt-auto flex flex-wrap justify-center gap-8 border-t border-slate-200 pt-12">
			{#each zones as zone (zone.id)}
				<div
					ondragover={handleDragOver}
					ondrop={(e) => handleDrop(e, zone.id)}
					data-wizard-target={`zone-${zone.id}`}
					class="relative flex h-32 w-32 flex-col items-center justify-center border-4 border-dashed transition-colors
                    {zone.color || 'border-slate-300'}"
					class:rounded-md={zone.shapeClass === 'rounded-md'}
					class:rounded-full={zone.shapeClass === 'rounded-full'}
					class:bg-green-50={boardTheme === 'recycle'}
					role="region"
					aria-label="Drop zone for {zone.name}"
				>
					{#if boardTheme === 'recycle'}
						<span class="mb-2 text-4xl">{zone.icon}</span>
						<span class="font-bold text-slate-600">{zone.name}</span>
					{:else if boardTheme === 'puzzle'}
						<span class="text-2xl font-bold text-slate-300">{zone.name}</span>
					{:else if zone.isTriangle}
						<!-- Triangle Outline using SVG because CSS borders are hard for outlines -->
						<svg width="80" height="80" viewBox="0 0 100 100">
							<polygon
								points="50,10 10,90 90,90"
								fill="none"
								stroke="#cbd5e1"
								stroke-width="4"
								stroke-dasharray="10,5"
							/>
						</svg>
					{:else}
						<span class="font-bold text-slate-300">{zone.name}</span>
					{/if}

					<!-- Show dropped items inside? -->
					{#each pieces.filter((p) => p.dropped && p.target === zone.id) as droppedPiece (droppedPiece.id)}
						<div class="absolute inset-0 flex items-center justify-center bg-green-100/50">
							<span class="text-3xl">✅</span>
						</div>
					{/each}
				</div>
			{/each}
		</div>
		<LessonWizard
			bind:this={wizard}
			bind:open={wizardOpen}
			container={area}
			steps={wizardSteps}
			lessonId={lesson.id}
		/>
	</div>
</LessonTemplate>
