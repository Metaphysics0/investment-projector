<script lang="ts">
	import './layout.css';
	import favicon from '$lib/assets/favicon.svg';
	import { page } from '$app/stores';

	let { children } = $props();
</script>

<svelte:head><link rel="icon" href={favicon} /></svelte:head>

<nav>
	<a href="/" class:active={$page.url.pathname === '/'}>Projection</a>
	<a href="/allocate" class:active={$page.url.pathname === '/allocate'}>Allocate</a>
</nav>

{@render children()}

<style>
	nav {
		display: flex;
		justify-content: center;
		gap: 4px;
		padding: 1rem 2rem 0;
		font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
		background: #f5f5f0;
	}
	nav a {
		font-size: 13px;
		font-weight: 500;
		color: #888780;
		text-decoration: none;
		padding: 5px 14px;
		border-radius: 20px;
		transition: background 0.15s, color 0.15s;
	}
	nav a:hover {
		color: #1a1a18;
		background: #ebe9e1;
	}
	nav a.active {
		color: #1a1a18;
		background: #e2e0d8;
	}
</style>
