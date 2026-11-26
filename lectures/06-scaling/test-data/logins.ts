// TESTING: Typed login cases shared by the data-driven login specs.
//
// Test data lives OUTSIDE the spec, so adding a role is a one-line change here and the
// spec file does not change at all.

export interface LoginCase {
	role: string;
	username: string;
	password: string;
	expectedBanner: string;
}

export const loginCases: LoginCase[] = [
	{ role: 'Admin', username: 'admin', password: 'admin123', expectedBanner: 'Admin Dashboard' },
	{ role: 'Editor', username: 'editor', password: 'editor123', expectedBanner: 'Content Studio' },
	{ role: 'Viewer', username: 'viewer', password: 'viewer123', expectedBanner: 'Welcome, Viewer' },
];

export interface InvalidLoginCase {
	scenario: string;
	username: string;
	password: string;
}

export const invalidLogins: InvalidLoginCase[] = [
	{ scenario: 'wrong password', username: 'admin', password: 'wrong-password' },
	{ scenario: 'unknown user', username: 'nobody', password: 'admin123' },
	{ scenario: 'empty fields', username: '', password: '' },
];
