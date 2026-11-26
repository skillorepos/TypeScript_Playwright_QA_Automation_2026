// DEVELOPMENT: Runs the local "Scaling Lab" app and API used by the Lecture 6 tests.
//
// Node's built-in `http` module only: no dependencies, no database, no internet.
// Data lives in memory and is reset on restart.
//
// Start it by hand:    node lectures/06-scaling/server/server.mjs
// Or let Playwright start it before the tests (see `webServer` in ../playwright.config.ts).
//
// API (JSON):
//   GET    /api/health                 200 { status: 'ok' }
//   POST   /api/login                  200 { username, role } | 400 | 401
//   POST   /api/register               201 { email } | 400 { error }
//   GET    /api/permissions/:username  200 { username, role, permissions } | 404
//   POST   /api/users                  201 User + Location | 400
//   GET    /api/users/:id              200 User | 404
//   DELETE /api/users/:id              204 | 404
//   GET    /api/slow?ms=1000           200 { waitedMs } after a delay (for the parallel benchmark)
//
// UI (static files in ./public):  /  /login  /register  /device  /users/:id   (".html" is optional)

import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join } from 'node:path';

const PORT = Number(process.env.PORT ?? 3002);
const PUBLIC_DIR = join(import.meta.dirname, 'public');

// ---------------------------------------------------------------------------------------
// 1. IN-MEMORY DATA. Demo credentials only: never store real passwords like this.
// ---------------------------------------------------------------------------------------
const PERMISSIONS = {
	admin: ['read', 'write', 'publish', 'manage-users'],
	editor: ['read', 'write', 'publish'],
	member: ['read', 'write'],
	viewer: ['read'],
};

const accounts = [
	{ username: 'admin', password: 'admin123', role: 'admin' },
	{ username: 'editor', password: 'editor123', role: 'editor' },
	{ username: 'viewer', password: 'viewer123', role: 'viewer' },
	{ username: 'alice', password: 'alice123', role: 'admin' },
	{ username: 'bob', password: 'bob123', role: 'member' },
];

// User profiles, created and deleted by the tests.
const users = [];
let nextUserId = 1;

// ---------------------------------------------------------------------------------------
// 2. HELPERS
// ---------------------------------------------------------------------------------------
// An error with an HTTP status. Throw it anywhere in a handler; the server turns it into
// a JSON answer like 404 { error: 'User 7 not found' }.
class HttpError extends Error {
	constructor(status, message) {
		super(message);
		this.status = status;
	}
}

// Writes a JSON response. No body (e.g. 204 No Content) means an empty response.
function send(res, status, body, headers = {}) {
	if (body === undefined) return res.writeHead(status, headers).end();
	res.writeHead(status, { 'Content-Type': 'application/json', ...headers }).end(JSON.stringify(body));
}

// Reads the request body (it arrives in chunks) and parses it as JSON.
async function readJson(req) {
	const chunks = [];
	for await (const chunk of req) chunks.push(chunk);
	const text = Buffer.concat(chunks).toString('utf8');
	if (!text) return {};
	try {
		return JSON.parse(text);
	} catch {
		throw new HttpError(400, 'Body must be valid JSON');
	}
}

// The registration rules. The register page shows exactly these messages.
// Returns the first broken rule, or undefined when the email is valid.
function emailError(email) {
	if (typeof email !== 'string' || !email.trim()) return 'Email is required';
	if (!email.includes('@')) return 'Missing @ symbol';
	const [local, domain, ...rest] = email.split('@');
	if (!local || rest.length > 0 || /\s/.test(local)) return 'Invalid email format';
	if (!/^[a-z0-9-]+(\.[a-z0-9-]+)+$/i.test(domain)) return 'Invalid domain';
	return undefined;
}

function findUser(id) {
	const user = users.find((u) => u.id === Number(id));
	if (!user) throw new HttpError(404, `User ${id} not found`);
	return user;
}

// ---------------------------------------------------------------------------------------
// 3. ROUTES: [method, path, handler]. `:name` becomes `params.name`.
//    A handler returns [status, body?, headers?] or throws an HttpError.
// ---------------------------------------------------------------------------------------
const routes = [
	['GET', '/api/health', () => [200, { status: 'ok' }]],

	['POST', '/api/login', async ({ req }) => {
		const { username, password } = await readJson(req);
		if (typeof username !== 'string' || typeof password !== 'string') {
			throw new HttpError(400, 'username and password are required');
		}
		const account = accounts.find((a) => a.username === username && a.password === password);
		if (!account) throw new HttpError(401, 'Invalid username or password');
		return [200, { username: account.username, role: account.role }];
	}],

	['POST', '/api/register', async ({ req }) => {
		const { email } = await readJson(req);
		const error = emailError(email);
		if (error) throw new HttpError(400, error);
		return [201, { email: email.trim() }];
	}],

	['GET', '/api/permissions/:username', ({ params }) => {
		const account = accounts.find((a) => a.username === params.username);
		if (!account) throw new HttpError(404, `User ${params.username} not found`);
		return [200, { username: account.username, role: account.role, permissions: PERMISSIONS[account.role] }];
	}],

	['POST', '/api/users', async ({ req }) => {
		const { name, email } = await readJson(req);
		if (typeof name !== 'string' || !name.trim()) throw new HttpError(400, 'name is required');
		const error = emailError(email);
		if (error) throw new HttpError(400, error);
		const user = { id: nextUserId++, name: name.trim(), email };
		users.push(user);
		return [201, user, { Location: `/api/users/${user.id}` }];
	}],

	['GET', '/api/users/:id', ({ params }) => [200, findUser(params.id)]],

	['DELETE', '/api/users/:id', ({ params }) => {
		users.splice(users.indexOf(findUser(params.id)), 1);
		return [204];
	}],

	// Simulates a slow backend call. The delay happens on the server, so tests that
	// call it from different workers really do overlap.
	['GET', '/api/slow', async ({ query }) => {
		const ms = Math.min(Number(query.get('ms') ?? 1000), 10_000);
		await new Promise((resolve) => setTimeout(resolve, ms));
		return [200, { waitedMs: ms }];
	}],
];

// Finds the route for a request. '/api/users/:id' becomes the regular expression
// ^/api/users/([^/]+)$, so '/api/users/7' matches and gives params = { id: '7' }.
function matchRoute(method, pathname) {
	for (const [m, pattern, handler] of routes) {
		if (m !== method) continue;
		const names = [];
		const re = new RegExp(`^${pattern.replace(/:(\w+)/g, (_, name) => (names.push(name), '([^/]+)'))}$`);
		const match = pathname.match(re);
		if (match) return { handler, params: Object.fromEntries(names.map((n, i) => [n, match[i + 1]])) };
	}
	return undefined;
}

// ---------------------------------------------------------------------------------------
// 4. STATIC UI FILES
// ---------------------------------------------------------------------------------------
const TYPES = { '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8' };

async function serveStatic(res, pathname) {
	let file = pathname === '/' ? 'index.html' : pathname.slice(1);
	// /users/7 is a page: profile.html reads the id from the URL.
	if (/^\/users\/\d+$/.test(pathname)) file = 'profile.html';
	// Clean URLs, as in the slides: /login serves login.html.
	else if (!extname(file)) file += '.html';
	if (file.includes('..') || !TYPES[extname(file)]) return false;
	try {
		const content = await readFile(join(PUBLIC_DIR, file));
		res.writeHead(200, { 'Content-Type': TYPES[extname(file)] }).end(content);
		return true;
	} catch {
		return false;
	}
}

// ---------------------------------------------------------------------------------------
// 5. SERVER: try an API route first, then a static file, otherwise answer 404.
// ---------------------------------------------------------------------------------------
const server = createServer(async (req, res) => {
	const url = new URL(req.url, `http://${req.headers.host}`);
	try {
		const route = matchRoute(req.method, url.pathname);
		if (route) {
			const [status, body, headers] = await route.handler({ req, params: route.params, query: url.searchParams });
			return send(res, status, body, headers);
		}
		if (req.method === 'GET' && (await serveStatic(res, url.pathname))) return;
		throw new HttpError(404, `No route for ${req.method} ${url.pathname}`);
	} catch (error) {
		if (error instanceof HttpError) return send(res, error.status, { error: error.message });
		console.error(error);
		send(res, 500, { error: 'Internal server error' });
	}
});

server.listen(PORT, () => console.log(`Lecture 6 app listening on http://localhost:${PORT}`));
