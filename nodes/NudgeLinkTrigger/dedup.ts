// Pure dedup for the polling trigger. Kept separate from the node so it can be tested without n8n.

/** What the trigger remembers between polls (stored in workflow static data). */
export interface Seen {
	/** Newest timestamp handled, exactly as the API sent it (it is also passed back as `since`). */
	ts: string;
	/** Ids handled at exactly that timestamp, so ties are not emitted twice. */
	ids: string[];
}

export interface Item {
	id: string;
	/** ISO-8601 timestamp: received_at for replies, created_at for leads. */
	ts: string;
}

const ms = (ts: string): number => Date.parse(ts);

/** Items come in any order; the newest ones decide the new state. */
function advance(items: Item[], seen: Seen | undefined): Seen {
	const top = Math.max(...items.map((i) => ms(i.ts)));
	const atTop = items.filter((i) => ms(i.ts) === top);
	const ts = atTop.map((i) => i.ts).sort().pop() as string;
	const ids = atTop.map((i) => i.id);
	if (seen && ms(seen.ts) === top) ids.push(...seen.ids);
	return { ts, ids: [...new Set(ids)] };
}

/**
 * Returns the items not handled yet, oldest first, plus the new state.
 * - First run (no state): nothing is emitted; the current newest items become the baseline.
 * - Later runs: an item is new if it is newer than the state, or at the same time as it but not yet seen.
 */
export function freshItems<T extends Item>(
	items: T[],
	seen: Seen | undefined,
): { fresh: T[]; seen: Seen | undefined } {
	if (items.length === 0) return { fresh: [], seen };
	if (!seen) return { fresh: [], seen: advance(items, undefined) };
	const fresh = items
		.filter((i) => {
			const d = ms(i.ts) - ms(seen.ts);
			return d > 0 || (d === 0 && !seen.ids.includes(i.id));
		})
		.sort((a, b) => ms(a.ts) - ms(b.ts));
	if (fresh.length === 0) return { fresh, seen };
	return { fresh, seen: advance(items, seen) };
}
