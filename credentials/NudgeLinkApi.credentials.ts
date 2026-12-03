import type {
	Icon,
	IAuthenticateGeneric,
	ICredentialTestRequest,
	ICredentialType,
	INodeProperties,
} from 'n8n-workflow';

export const NUDGELINK_API_BASE = 'https://api.nudgelink.co/api/public/v1';

export class NudgeLinkApi implements ICredentialType {
	name = 'nudgeLinkApi';
	displayName = 'NudgeLink API';
	icon: Icon = { light: 'file:../icons/nudgelink.svg', dark: 'file:../icons/nudgelink.svg' };
	documentationUrl = 'https://nudgelink.co/docs/api';

	properties: INodeProperties[] = [
		{
			displayName: 'API Key',
			name: 'apiKey',
			type: 'string',
			typeOptions: { password: true },
			default: '',
			required: true,
			description:
				'Create it in NudgeLink under Settings → Integrations → API keys (only the account owner sees this card). Use "Read and write" if you want Add Companies to Do-Not-Contact List.',
		},
	];

	authenticate: IAuthenticateGeneric = {
		type: 'generic',
		properties: {
			headers: {
				Authorization: '=Bearer {{$credentials.apiKey}}',
			},
		},
	};

	test: ICredentialTestRequest = {
		request: {
			baseURL: NUDGELINK_API_BASE,
			url: '/me',
		},
	};
}
