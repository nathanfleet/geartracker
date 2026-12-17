<script lang="ts">
	import { resolve } from '$app/paths';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
</script>

<p><a href={resolve('/')}>← All categories</a></p>

<h1>{data.category.name}</h1>

<section aria-labelledby="products-heading">
	<h2 id="products-heading">Products</h2>
	<p class="empty">No products yet</p>
</section>

<style>
	h1 {
		overflow-wrap: anywhere;
	}
	.empty {
		color: #4a5560;
	}
</style>
