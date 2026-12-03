import {
	NodeConnectionTypes,
	type INodeProperties,
	type INodeType,
	type INodeTypeDescription,
} from 'n8n-workflow';
import { NUDGELINK_API_BASE } from '../../credentials/NudgeLinkApi.credentials';

const campaignIdField: INodeProperties = {
	displayName: 'Campaign ID',
	name: 'campaignId',
	type: 'string',
	default: '',
	required: true,
	displayOptions: { show: { resource: ['campaign'], operation: ['getStats'] } },
	description: 'The campaign ID, from Campaign → Get Many',
};

export class NudgeLink implements INodeType {
	description: INodeTypeDescription = {
		displayName: 'NudgeLink',
		name: 'nudgeLink',
		icon: { light: 'file:../../icons/nudgelink.svg', dark: 'file:../../icons/nudgelink.svg' },
		group: ['transform'],
		version: 1,
		subtitle: '={{$parameter["resource"] + ": " + $parameter["operation"]}}',
		description: 'Read campaigns, replies and leads, and add companies to the do-not-contact list',
		defaults: { name: 'NudgeLink' },
		inputs: [NodeConnectionTypes.Main],
		outputs: [NodeConnectionTypes.Main],
		credentials: [{ name: 'nudgeLinkApi', required: true }],
		requestDefaults: {
			baseURL: NUDGELINK_API_BASE,
			headers: { Accept: 'application/json' },
		},
		properties: [
			{
				displayName: 'Resource',
				name: 'resource',
				type: 'options',
				noDataExpression: true,
				options: [
					{ name: 'Campaign', value: 'campaign' },
					{ name: 'Do-Not-Contact', value: 'doNotContact' },
					{ name: 'Lead', value: 'lead' },
					{ name: 'Reply', value: 'reply' },
				],
				default: 'campaign',
			},

			// Campaign
			{
				displayName: 'Operation',
				name: 'operation',
				type: 'options',
				noDataExpression: true,
				displayOptions: { show: { resource: ['campaign'] } },
				options: [
					{
						name: 'Get Many',
						value: 'getMany',
						action: 'Get many campaigns',
						routing: { request: { method: 'GET', url: '/campaigns' } },
					},
					{
						name: 'Get Stats',
						value: 'getStats',
						action: 'Get campaign stats',
						routing: { request: { method: 'GET', url: '=/campaigns/{{$parameter.campaignId}}/stats' } },
					},
				],
				default: 'getMany',
			},
			campaignIdField,

			// Reply
			{
				displayName: 'Operation',
				name: 'operation',
				type: 'options',
				noDataExpression: true,
				displayOptions: { show: { resource: ['reply'] } },
				options: [
					{
						name: 'Get Many',
						value: 'getMany',
						action: 'Get many replies',
						routing: { request: { method: 'GET', url: '/replies' } },
					},
				],
				default: 'getMany',
			},
			{
				// In a collection so an unset value is not sent at all: the API answers 422 to `since=`.
				displayName: 'Options',
				name: 'options',
				type: 'collection',
				placeholder: 'Add Option',
				default: {},
				displayOptions: { show: { resource: ['reply'], operation: ['getMany'] } },
				options: [
					{
						displayName: 'Since',
						name: 'since',
						type: 'dateTime',
						default: '',
						description: 'Only replies received after this time (newest first)',
						routing: { send: { type: 'query', property: 'since' } },
					},
				],
			},
			{
				displayName: 'Limit',
				name: 'limit',
				type: 'number',
				typeOptions: { minValue: 1, maxValue: 100 },
				default: 50,
				displayOptions: { show: { resource: ['reply'], operation: ['getMany'] } },
				description: 'Max number of results to return',
				routing: { request: { qs: { limit: '={{$value}}' } } },
			},

			// Lead
			{
				displayName: 'Operation',
				name: 'operation',
				type: 'options',
				noDataExpression: true,
				displayOptions: { show: { resource: ['lead'] } },
				options: [
					{
						name: 'Get Many',
						value: 'getMany',
						action: 'Get many leads',
						routing: { request: { method: 'GET', url: '/leads' } },
					},
				],
				default: 'getMany',
			},
			{
				displayName: 'Limit',
				name: 'limit',
				type: 'number',
				typeOptions: { minValue: 1, maxValue: 100 },
				default: 50,
				displayOptions: { show: { resource: ['lead'], operation: ['getMany'] } },
				description: 'Max number of results to return',
				routing: { request: { qs: { limit: '={{$value}}' } } },
			},

			// Do-Not-Contact
			{
				displayName: 'Operation',
				name: 'operation',
				type: 'options',
				noDataExpression: true,
				displayOptions: { show: { resource: ['doNotContact'] } },
				options: [
					{
						name: 'Add Companies',
						value: 'addCompanies',
						action: 'Add companies to the do not contact list',
						routing: { request: { method: 'POST', url: '/exclusions' } },
					},
				],
				default: 'addCompanies',
			},
			{
				displayName: 'Companies',
				name: 'companies',
				type: 'string',
				typeOptions: { multipleValues: true, multipleValueButtonText: 'Add company' },
				default: [],
				required: true,
				displayOptions: { show: { resource: ['doNotContact'], operation: ['addCompanies'] } },
				description: 'Company names, domains or LinkedIn company URLs. Up to 50. Emails and personal profiles are refused.',
				routing: { send: { type: 'body', property: 'companies' } },
			},
			{
				displayName: 'Reason',
				name: 'reason',
				type: 'options',
				options: [
					{ name: 'Customer', value: 'customer' },
					{ name: 'Partner', value: 'partner' },
					{ name: 'Competitor', value: 'competitor' },
					{ name: 'Manual', value: 'manual' },
				],
				default: 'manual',
				displayOptions: { show: { resource: ['doNotContact'], operation: ['addCompanies'] } },
				routing: { send: { type: 'body', property: 'reason' } },
			},
		],
		usableAsTool: true,
	};
}
