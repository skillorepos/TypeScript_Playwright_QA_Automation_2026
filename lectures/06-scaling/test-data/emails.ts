// TESTING: Email datasets shared by the UI and API registration specs.
//
// One dataset, two layers: registration-validation.spec.ts types these into the page,
// registration.api.spec.ts sends them straight to POST /api/register.

export interface InvalidEmailCase {
	input: string;
	error: string;
}

export const invalidEmails: InvalidEmailCase[] = [
	{ input: 'plainaddress', error: 'Missing @ symbol' },
	{ input: '@no-local-part.com', error: 'Invalid email format' },
	{ input: 'john doe@example.com', error: 'Invalid email format' },
	{ input: 'user@.com', error: 'Invalid domain' },
	{ input: 'user@localhost', error: 'Invalid domain' },
	{ input: '', error: 'Email is required' },
];

export const validEmails: string[] = ['user@example.com', 'first.last@sub.example.org', 'qa+tag@test-company.io'];
