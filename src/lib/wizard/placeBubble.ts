export type Box = { top: number; left: number; width: number; height: number };
export type Placement = { side: 'below' | 'above'; top: number; left: number; arrowLeft: number };

/** Puts the bubble under the target, or over it when there is no room; never on top of it. */
export function placeBubble(
	target: Box,
	container: { width: number; height: number },
	bubble: { width: number; height: number },
	gap = 16
): Placement {
	const below = container.height - (target.top + target.height) - gap;
	const above = target.top - gap;
	const side = below >= bubble.height || below >= above ? 'below' : 'above';
	const center = target.left + target.width / 2;
	const maxLeft = Math.max(8, container.width - bubble.width - 8);
	const left = Math.min(Math.max(8, center - bubble.width / 2), maxLeft);
	return {
		side,
		top: side === 'below' ? target.top + target.height + gap : target.top - gap - bubble.height,
		left,
		arrowLeft: Math.min(Math.max(20, center - left), bubble.width - 20)
	};
}
