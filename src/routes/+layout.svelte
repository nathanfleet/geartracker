<script lang="ts">
	import favicon from '#lib/assets/favicon.svg';
	import { resolve } from '$app/paths';
	import type { LayoutProps } from './$types';

	let { children }: LayoutProps = $props();
</script>

<svelte:head>
	<link rel="icon" href={favicon} />
	<title>Gear Tracker</title>
</svelte:head>

<header>
	<a class="brand" href={resolve('/')}>Gear Tracker</a>
</header>

<main>
	{@render children()}
</main>

<style>
	:global(*, *::before, *::after) {
		box-sizing: border-box;
	}
	:global(body) {
		margin: 0;
		font-family: system-ui, sans-serif;
		line-height: 1.5;
		color: #1b1f24;
		background: #fafafa;
	}
	header {
		padding: 0.75rem 1rem;
		background: #1f3d2b;
	}
	.brand {
		color: #fff;
		font-weight: 700;
		text-decoration: none;
	}
	main {
		max-width: 48rem;
		margin: 0 auto;
		padding: 1rem;
	}
</style>
