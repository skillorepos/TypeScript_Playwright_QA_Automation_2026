// DEVELOPMENT: Renders the shared, responsive header on every Scaling Lab page.
document.querySelector('header.topbar').innerHTML = `
	<a class="brand" href="/">Scaling Lab</a>
	<button type="button" aria-expanded="false" aria-controls="main-nav">Menu</button>
	<nav id="main-nav" aria-label="Main">
		<a href="/login.html">Sign in</a>
		<a href="/register.html">Register</a>
		<a href="/device.html">Device</a>
	</nav>`;

const menuButton = document.querySelector('header.topbar button');
menuButton.addEventListener('click', () => {
	const open = document.getElementById('main-nav').classList.toggle('open');
	menuButton.setAttribute('aria-expanded', String(open));
});
