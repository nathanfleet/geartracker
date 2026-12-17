<script lang="ts">
	import { page } from '$app/state';
	import { resolve } from '$app/paths';
</script>

<h1>{page.status === 404 ? 'Page not found' : 'Something went wrong'}</h1>
<p>
	{page.status === 404
		? 'This page does not exist, or it is not yours to see.'
		: 'Please try again in a moment.'}
</p>
<p><a href={resolve('/')}>Back to your categories</a></p>
