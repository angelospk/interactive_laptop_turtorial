<script lang="ts">
	import { PhoneOff, Mic, MicOff, Video, VideoOff } from 'lucide-svelte';
	import ViberDesktop from './ViberDesktop.svelte';
	import { toast } from 'svelte-sonner';
	import { onDestroy, untrack } from 'svelte';
	import { normalizeMeetingCode } from '$lib/lessons/goalHandlers';
	import { getPracticeFeedback } from '$lib/lessons/practiceFeedback';
	import { localize } from '$lib/i18n/ui';

	let {
		active = true,
		config = {},
		onAction
	} = $props<{
		active?: boolean;
		config?: {
			goal?: string;
			targetContact?: string;
			meetingCode?: string;
			guideTarget?: string | null;
		};
		onAction: (action: string, data?: Record<string, unknown>) => void;
	}>();
	const feedback = getPracticeFeedback();
	const goal = $derived(active ? config.goal : undefined);

	type CallState = 'idle' | 'calling' | 'active';

	let callState = $state<CallState>('idle');
	let muted = $state(false);
	/** The learner's own camera. Not a lesson event. */
	let cameraOn = $state(true);
	let callDuration = $state(0);
	let durationInterval: ReturnType<typeof setInterval> | null = null;
	let connectTimeout: ReturnType<typeof setTimeout> | null = null;
	let callingToastId: string | number | null = null;

	function clearCallTimers() {
		if (connectTimeout) {
			clearTimeout(connectTimeout);
			connectTimeout = null;
		}
		if (durationInterval) {
			clearInterval(durationInterval);
			durationInterval = null;
		}
		if (callingToastId !== null) {
			toast.dismiss(callingToastId);
			callingToastId = null;
		}
	}

	onDestroy(clearCallTimers);

	$effect(() => {
		const target = config.guideTarget;
		if (!target?.startsWith('videocall-')) return;
		untrack(() => {
			if (target === 'videocall-start' && callState !== 'idle') {
				clearCallTimers();
				callState = 'idle';
			} else if (target !== 'videocall-start' && callState === 'idle') {
				// Show the in-call controls after a skipped step. No call is placed
				// and no completion event is emitted.
				callState = 'active';
				muted = false;
			}
		});
	});

	const firstContact = $derived(config.targetContact || localize('Ελένη', 'Eleni'));
	let currentName = $state('');
	const contact = $derived(currentName || firstContact);
	let videoStarted = $state(true);
	const guidingCall = $derived(
		!!goal && ['start-videocall', 'mute-call', 'end-call'].includes(goal)
	);

	// Scheduled meeting (Zoom/Meet/Teams style): the learner types the code from the invitation.
	const isMeeting = $derived(!!config.meetingCode);
	let codeInput = $state('');
	const codeReady = $derived(
		!!codeInput &&
			normalizeMeetingCode(codeInput) === normalizeMeetingCode(config.meetingCode ?? '')
	);
	let codeError = $state(false);

	function joinMeeting() {
		const code = codeInput.trim();
		if (!code) return;
		onAction('join-meeting', { code });
		if (normalizeMeetingCode(code) !== normalizeMeetingCode(config.meetingCode ?? '')) {
			codeError = true;
			return;
		}
		codeError = false;
		clearCallTimers();
		callState = 'active';
		durationInterval = setInterval(() => {
			callDuration++;
		}, 1000);
	}

	const needsFirstContact = $derived(
		goal === 'start-videocall' || config.guideTarget === 'videocall-start'
	);
	function startCall(name: string, video: boolean) {
		if (needsFirstContact && name !== firstContact) {
			feedback.miss();
			toast.info(
				localize(
					`Επιλέξατε άλλη συνομιλία. Ανοίξτε τη συνομιλία με την ${firstContact} και πατήστε την κάμερα.`,
					`Open the conversation with ${firstContact} and press the camera.`
				)
			);
			return;
		}
		clearCallTimers();
		currentName = name;
		cameraOn = video;
		videoStarted = video;
		callDuration = 0;
		muted = false;
		if (goal === 'mute-call' || goal === 'end-call') feedback.progress();
		callState = 'calling';
		callingToastId = toast.loading(localize(`Κλήση προς ${contact}...`, `Calling ${contact}...`));
		connectTimeout = setTimeout(() => {
			connectTimeout = null;
			if (callingToastId !== null) {
				toast.dismiss(callingToastId);
				callingToastId = null;
			}
			callState = 'active';
			toast.success(localize(`Σύνδεση με ${contact}`, `Connected to ${contact}`));
			durationInterval = setInterval(() => {
				callDuration++;
			}, 1000);
		}, 2000);
		if (video) onAction('start-videocall', { contact, intended: contact === firstContact });
	}

	function toggleCamera() {
		cameraOn = !cameraOn;
		if (cameraOn && !videoStarted) {
			videoStarted = true;
			onAction('start-videocall', { contact, intended: contact === firstContact });
		}
	}

	function toggleMute() {
		muted = !muted;
		onAction('mute-call', { muted });
		toast(
			muted
				? localize('Σίγαση ενεργοποιήθηκε', 'Microphone muted')
				: localize('Σίγαση απενεργοποιήθηκε', 'Microphone unmuted')
		);
	}

	function endCall() {
		clearCallTimers();
		callState = 'idle';
		callDuration = 0;
		muted = false;
		cameraOn = true;
		videoStarted = true;
		onAction('end-call', {});
		toast.success(localize('Η κλήση τερματίστηκε', 'Call ended'));
	}

	function formatDuration(secs: number) {
		const m = Math.floor(secs / 60)
			.toString()
			.padStart(2, '0');
		const s = (secs % 60).toString().padStart(2, '0');
		return `${m}:${s}`;
	}

	const round =
		'flex h-16 w-16 items-center justify-center rounded-full focus-visible:ring-4 focus-visible:ring-white focus-visible:outline-none';
</script>

{#snippet portrait(hair: string, top: string)}
	<svg
		viewBox="0 0 200 150"
		class="h-full w-full"
		preserveAspectRatio="xMidYMax slice"
		aria-hidden="true"
	>
		<path fill="#c9d6cf" d="M0 0h200v150H0z" />
		<path fill="#eef4f6" d="M18 14h46v58H18z" />
		<path stroke="#a3b5ad" stroke-width="3" d="M41 14v58M18 42h46" />
		<path fill="#8a6a4c" d="M146 62h40v5h-40z" />
		<path
			fill="#4d7c5b"
			d="M166 62c-14-8-14-22-8-32 8 6 12 18 8 32zm2 0c0-14 6-22 14-26 2 12-4 22-14 26z"
		/>
		<path fill={hair} d="M70 74c-4-44 64-44 60 0l2 22H68z" />
		<path fill={top} d="M48 150c0-30 20-40 52-40s52 10 52 40z" />
		<path fill="#d9a684" d="M90 92h20v24a10 10 0 0 1-20 0z" />
		<ellipse cx="100" cy="76" rx="22" ry="27" fill="#e6b896" />
		<path fill={hair} d="M77 70c4-24 42-24 46 0-14-4-22-10-26-14-4 6-12 12-20 14z" />
		<g fill="#3b2f2a"><circle cx="92" cy="77" r="2.4" /><circle cx="109" cy="77" r="2.4" /></g>
		<path
			fill="none"
			stroke="#8c4a3c"
			stroke-width="2.4"
			stroke-linecap="round"
			d="M92 89c5 5 12 5 17 0"
		/>
	</svg>
{/snippet}

{#snippet initial(size: string)}
	<div
		class={[
			'flex items-center justify-center rounded-full bg-[#7360f2] font-medium text-white',
			size
		]}
		aria-hidden="true"
	>
		{#if isMeeting}
			<Video class="h-1/2 w-1/2" />
		{:else}
			{contact.charAt(0).toUpperCase()}
		{/if}
	</div>
{/snippet}

{#if !isMeeting}
	<div class="h-full" hidden={callState !== 'idle'}>
		<ViberDesktop
			{firstContact}
			{needsFirstContact}
			visibleApp={callState === 'idle'}
			guided={callState === 'idle' && guidingCall}
			oncall={startCall}
		/>
	</div>
{/if}
{#if isMeeting || callState !== 'idle'}
	<div class="@container flex h-full flex-col overflow-y-auto bg-[#1f1d2b] text-base text-white">
		{#if callState === 'active'}
			<div class="relative min-h-52 flex-1 overflow-hidden bg-slate-800">
				{#if videoStarted}
					<div class="absolute inset-0">{@render portrait('#6b4a35', '#2f6f8f')}</div>
				{:else}
					<div class="absolute inset-0 flex items-center justify-center">
						{@render initial('h-24 w-24 text-4xl')}
					</div>
				{/if}
				<div class="absolute top-3 left-3 max-w-[60%] rounded-md bg-black/75 px-3 py-2">
					<h2 class="font-semibold [overflow-wrap:anywhere]">
						{isMeeting ? localize('Σύσκεψη', 'Meeting') : contact}
					</h2>
					<p>
						{isMeeting
							? localize(
									`Είστε στη σύσκεψη · ${formatDuration(callDuration)}`,
									`In the meeting · ${formatDuration(callDuration)}`
								)
							: formatDuration(callDuration)}
					</p>
				</div>
				<!-- What the other person sees of the learner -->
				<div
					class="absolute right-2 bottom-2 h-16 w-20 overflow-hidden rounded-lg border-2 border-white bg-slate-700 @md:right-3 @md:bottom-3 @md:h-28 @md:w-36"
				>
					{#if cameraOn}
						{@render portrait('#c8c8c8', '#8a4f6d')}
					{:else}
						<div class="flex h-full items-center justify-center"><VideoOff class="h-8 w-8" /></div>
					{/if}
					<span class="absolute bottom-0 left-0 flex items-center gap-1 bg-black/75 px-2 text-sm">
						{localize('Εσείς', 'You')}
						{#if muted}<MicOff class="h-4 w-4" />{/if}
					</span>
				</div>
			</div>
			{#if muted}
				<p class="shrink-0 bg-amber-200 px-4 py-2 text-center text-slate-900" role="status">
					{localize(
						'Το μικρόφωνό σας είναι κλειστό. Οι άλλοι δεν σας ακούν.',
						'Your microphone is off. The others cannot hear you.'
					)}
				</p>
			{/if}
		{:else}
			<div class="flex flex-1 flex-col items-center justify-center gap-3 p-4 text-center">
				{@render initial('h-24 w-24 text-4xl')}
				<h2 class="text-2xl font-semibold [overflow-wrap:anywhere]">
					{isMeeting ? localize('Σύσκεψη', 'Meeting') : contact}
				</h2>
				{#if isMeeting}
					<p>{localize('Συμμετοχή σε προγραμματισμένη σύσκεψη', 'Joining a scheduled meeting')}</p>
				{:else}
					<p role="status">
						{videoStarted
							? localize('Βιντεοκλήση σε εξέλιξη…', 'Video call in progress…')
							: localize('Φωνητική κλήση σε εξέλιξη…', 'Voice call in progress…')}
					</p>
				{/if}
			</div>
		{/if}

		<!-- Call Controls: every button says what it does -->
		<div
			class="flex shrink-0 flex-wrap items-start justify-center gap-x-2 gap-y-3 bg-[#14121d] p-4 @md:gap-x-8"
		>
			{#if isMeeting && callState === 'idle'}
				<form
					class="flex w-full max-w-xs flex-col items-stretch gap-2"
					onsubmit={(e) => {
						e.preventDefault();
						joinMeeting();
					}}
				>
					<label for="meeting-code">{localize('Κωδικός σύσκεψης', 'Meeting code')}</label>
					<input
						data-coach={goal === 'join-meeting' && !codeReady
							? localize('Γράψτε τον κωδικό της πρόσκλησης.', 'Type the invitation code.')
							: undefined}
						data-coach-action="type"
						id="meeting-code"
						bind:value={codeInput}
						inputmode="numeric"
						autocomplete="off"
						aria-describedby={codeError ? 'meeting-code-error' : undefined}
						aria-invalid={codeError}
						oninput={() => (codeError = false)}
						class="h-14 rounded-lg border-2 border-slate-400 bg-white px-4 text-center text-xl tracking-wide text-slate-900 focus-visible:ring-4 focus-visible:ring-[#9d90ff] focus-visible:outline-none"
					/>
					{#if codeError}
						<div id="meeting-code-error" class="text-red-200" role="alert">
							<p>{localize('Ο κωδικός δεν είναι σωστός', 'The code is incorrect')}</p>
							<p>
								{localize(
									'Συγκρίνετέ τον με την πρόσκληση και γράψτε τον ξανά.',
									'Compare it with the invitation and type it again.'
								)}
							</p>
						</div>
					{/if}
					<button
						data-coach={goal === 'join-meeting' && codeReady
							? localize('Πατήστε «Συμμετοχή».', 'Press Join.')
							: undefined}
						type="submit"
						class="min-h-12 rounded-lg bg-[#6650e8] px-8 font-semibold hover:bg-[#543fd0] focus-visible:ring-4 focus-visible:ring-white focus-visible:outline-none"
					>
						{localize('Συμμετοχή', 'Join')}
					</button>
				</form>
			{:else}
				{#if callState === 'active'}
					<div class="flex w-20 flex-col items-center gap-2 text-center">
						<button
							type="button"
							class={[
								round,
								muted ? 'bg-amber-200 text-slate-900' : 'bg-slate-600 hover:bg-slate-500'
							]}
							onclick={toggleMute}
							title={muted ? localize('Άρση σίγασης', 'Unmute') : localize('Σίγαση', 'Mute')}
							aria-label={muted ? localize('Άρση σίγασης', 'Unmute') : localize('Σίγαση', 'Mute')}
							data-coach={goal === 'mute-call'
								? localize('Πατήστε το μικρόφωνο.', 'Press the microphone.')
								: undefined}
							data-guide="videocall-mute"
						>
							{#if muted}
								<MicOff class="h-7 w-7" />
							{:else}
								<Mic class="h-7 w-7" />
							{/if}
						</button>
						<span aria-hidden="true"
							>{muted ? localize('Άρση σίγασης', 'Unmute') : localize('Σίγαση', 'Mute')}</span
						>
					</div>
					<div class="flex w-20 flex-col items-center gap-2 text-center">
						<button
							type="button"
							class={[
								round,
								cameraOn ? 'bg-slate-600 hover:bg-slate-500' : 'bg-amber-200 text-slate-900'
							]}
							onclick={toggleCamera}
							data-coach={goal === 'start-videocall' && !videoStarted
								? localize(
										'Ανοίξτε την κάμερα για βιντεοκλήση.',
										'Turn on the camera to start a video call.'
									)
								: undefined}
							data-guide={!videoStarted ? 'videocall-start' : undefined}
							aria-label={cameraOn
								? localize('Κλείσιμο κάμερας', 'Turn camera off')
								: localize('Άνοιγμα κάμερας', 'Turn camera on')}
						>
							{#if cameraOn}
								<Video class="h-7 w-7" />
							{:else}
								<VideoOff class="h-7 w-7" />
							{/if}
						</button>
						<span aria-hidden="true">{localize('Κάμερα', 'Camera')}</span>
					</div>
				{/if}
				<div class="flex w-20 flex-col items-center gap-2 text-center">
					<button
						type="button"
						class={[round, 'bg-red-700 hover:bg-red-800']}
						onclick={endCall}
						title={localize('Τερματισμός κλήσης', 'End call')}
						aria-label={localize('Τερματισμός κλήσης', 'End call')}
						data-coach={goal === 'end-call'
							? localize('Πατήστε το κόκκινο ακουστικό.', 'Press the red phone.')
							: undefined}
						data-guide="videocall-end"
					>
						<PhoneOff class="h-7 w-7" />
					</button>
					<span aria-hidden="true">{localize('Τέλος', 'End')}</span>
				</div>
			{/if}
		</div>
	</div>
{/if}
