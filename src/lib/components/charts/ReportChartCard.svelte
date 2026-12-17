<script lang="ts">
	import type { Snippet } from 'svelte';
	import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '#lib/components/ui/card/index.js';

	/** Khung thẻ biểu đồ: tiêu đề, mô tả ngắn (tùy chọn), nội dung và chân thẻ */
	interface Props {
		title: string;
		description?: string;
		class?: string;
		actions?: Snippet;
		footer?: Snippet;
		children: Snippet;
	}

	let { title, description, class: className = '', actions, footer, children }: Props = $props();
</script>

<Card class={`gap-0 border py-0 shadow-none ${className}`}>
	<CardHeader class="flex flex-row flex-wrap items-start justify-between gap-3 px-5 pt-4 pb-2">
		<div class="min-w-0 space-y-1">
			<CardTitle class="text-sm font-semibold">{title}</CardTitle>
			{#if description}
				<CardDescription class="text-xs">{description}</CardDescription>
			{/if}
		</div>
		<div class="flex shrink-0 flex-wrap items-center gap-2">
			{@render actions?.()}
		</div>
	</CardHeader>
	<CardContent class="px-5 pt-2 pb-5">
		{@render children()}
	</CardContent>
	{#if footer}
		<div class="border-t bg-muted/30 px-5 py-3 text-xs text-muted-foreground">
			{@render footer()}
		</div>
	{/if}
</Card>
