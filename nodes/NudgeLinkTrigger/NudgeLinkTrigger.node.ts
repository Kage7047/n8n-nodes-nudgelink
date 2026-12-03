import {
	NodeConnectionTypes,
	type IDataObject,
	type INodeExecutionData,
	type INodeType,
	type INodeTypeDescription,
	type IPollFunctions,
} from 'n8n-workflow';
import { NUDGELINK_API_BASE } from '../../credentials/NudgeLinkApi.credentials';
import { freshItems, type Item, type Seen } from './dedup';

interface Row extends Item {
	raw: IDataObject;
}

export class NudgeLinkTrigger implements INodeType {
	description: INodeTypeDescription = {
		displayName: 'NudgeLink Trigger',
		name: 'nudgeLinkTrigger',
		icon: { light: 'file:../../icons/nudgelink.svg', dark: 'file:../../icons/nudgelink.svg' },
		subtitle: '={{$parameter["event"]}}',
		group: ['trigger'],
		version: 1,
		description: 'Starts the workflow when NudgeLink has a new reply or a new lead',
		defaults: { name: 'NudgeLink Trigger' },
		inputs: [],
		outputs: [NodeConnectionTypes.Main],
		credentials: [{ name: 'nudgeLinkApi', required: true }],
		polling: true,
		properties: [
			{
				displayName: 'Event',
				name: 'event',
				type: 'options',
				default: 'newReply',
				options: [
					{ name: 'New Reply', value: 'newReply', description: 'Any reply from a prospect' },
					{
						name: 'New Interested Reply',
						value: 'newInterestedReply',
						description: 'Replies NudgeLink classified as positive (interested)',
					},
					{ name: 'New Lead', value: 'newLead', description: 'A person added to a campaign' },
				],
			},
		],
	};

	async poll(this: IPollFunctions): Promise<INodeExecutionData[][] | null> {
		const event = this.getNodeParameter('event') as string;
		const isLead = event === 'newLead';
		const interestedOnly = event === 'newInterestedReply';
		const manual = this.getMode() === 'manual';
		const staticData = this.getWorkflowStaticData('node');
		const seen = staticData.seen as Seen | undefined;

		// The API returns newest first. Replies can be filtered server-side by `since`; leads cannot.
		const qs: IDataObject = { limit: 100 };
		if (!manual && !isLead && seen) qs.since = seen.ts;
		const body = (await this.helpers.httpRequestWithAuthentication.call(this, 'nudgeLinkApi', {
			method: 'GET',
			url: `${NUDGELINK_API_BASE}${isLead ? '/leads' : '/replies'}`,
			qs,
			json: true,
		})) as { items: IDataObject[] };

		const rows: Row[] = [];
		for (const raw of body.items ?? []) {
			const ts = raw[isLead ? 'created_at' : 'received_at'];
			if (typeof ts !== 'string' || Number.isNaN(Date.parse(ts))) continue;
			rows.push({ id: String(raw.id), ts, raw });
		}
		const keep = (r: Row) => !interestedOnly || r.raw.classification === 'positive';

		// Test runs: show the newest matching item and leave the stored state alone.
		if (manual) {
			const latest = rows.find(keep);
			return latest ? [[{ json: latest.raw }]] : null;
		}

		// freshItems records every item, then the event filter applies to what is emitted.
		const { fresh, seen: next } = freshItems(rows, seen);
		if (next) staticData.seen = next;
		const out = fresh.filter(keep).map((r) => ({ json: r.raw }));
		return out.length ? [out] : null;
	}
}
