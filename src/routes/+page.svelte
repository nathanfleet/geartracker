<script lang="ts">
	import { enhance } from '$app/forms';
	import { resolve } from '$app/paths';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();
	const error = $derived(form && 'error' in form ? form.error : undefined);
</script>

<h1>Your categories</h1>

{#if data.categories.length === 0}
	<p class="empty">Create your first category</p>
{:else}
	<ul class="categories">
		{#each data.categories as category (category.id)}
			<li>
				<a href={resolve('/c/[categoryId]', { categoryId: category.id })}>{category.name}</a>
			</li>
		{/each}
	</ul>
{/if}

<form method="POST" action="?/createCategory" use:enhance>
	<label for="category-name">New category</label>
	<div class="row">
		<input
			id="category-name"
			name="name"
			autocomplete="off"
			placeholder="e.g. Rain shell"
			value={form && 'name' in form ? form.name : ''}
			aria-invalid={error ? 'true' : undefined}
			aria-describedby={error ? 'category-name-error' : undefined}
		/>
		<button type="submit">Create</button>
	</div>
	{#if error}
		<p id="category-name-error" class="error" role="alert">{error}</p>
	{/if}
</form>

<style>
	.empty {
		color: #4a5560;
	}
	.categories {
		list-style: none;
		padding: 0;
		margin: 0 0 1.5rem;
	}
	.categories li + li {
		border-top: 1px solid #e3e6ea;
	}
	.categories a {
		display: block;
		padding: 0.75rem 0;
		color: #1f3d2b;
		font-weight: 600;
		overflow-wrap: anywhere;
	}
	label {
		display: block;
		font-weight: 600;
		margin-bottom: 0.25rem;
	}
	.row {
		display: flex;
		gap: 0.5rem;
	}
	input {
		flex: 1;
		min-width: 0;
		font: inherit;
		padding: 0.5rem;
		border: 1px solid #8a949e;
		border-radius: 4px;
	}
	input[aria-invalid='true'] {
		border-color: #b3261e;
	}
	button {
		font: inherit;
		padding: 0.5rem 1rem;
		border: 0;
		border-radius: 4px;
		background: #1f3d2b;
		color: #fff;
		cursor: pointer;
	}
	.error {
		color: #b3261e;
		margin: 0.25rem 0 0;
	}
</style>
