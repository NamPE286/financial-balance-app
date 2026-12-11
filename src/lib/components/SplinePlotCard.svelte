<script lang="ts">
	import { Badge } from '#lib/components/ui/badge/index.js';
	import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '#lib/components/ui/card/index.js';
	import type { SplineFunctionSummary } from '#lib/finance';
	import type { Point2D } from '#lib/math';
	import { Lock } from '@lucide/svelte';

	/** Thẻ CHỈ HIỂN THỊ (trang Báo cáo): đồ thị hàm spline + hệ số & sai số LOO */
	interface Props {
		title: string;
		description: string;
		knots: Point2D[];
		summary: SplineFunctionSummary | null;
		marker?: { x: number; y: number; label: string } | null;
		emptyNote: string;
		formatX: (v: number) => string;
	}

	let { title, description, knots, summary, marker = null, emptyNote, formatX }: Props = $props();
	const W = 320;
	const H = 150;
	const PAD = { l: 8, r: 8, t: 10, b: 10 };

	function evalSegments(s: SplineFunctionSummary, x: number): number {
		const seg =
			s.segments.find((g) => x >= g.x0 && x <= g.x1) ??
			(x < s.domain[0] ? s.segments[0] : s.segments[s.segments.length - 1]);
		const dx = Math.max(seg.x0, Math.min(seg.x1, x)) - seg.x0;
		return seg.a + seg.b * dx + seg.c * dx * dx + seg.d * dx * dx * dx;
	}

	let plot = $derived.by(() => {
		if (!summary || summary.segments.length === 0) return null;
		const [x0, x1] = summary.domain;
		const samples: { x: number; y: number }[] = [];
		const steps = 80;
		for (let i = 0; i <= steps; i++) {
			const x = x0 + ((x1 - x0) * i) / steps;
			samples.push({ x, y: evalSegments(summary, x) });
		}
		const valid = knots.filter((k) => k.x > 0 && k.y > 0);
		const ys = [...samples.map((p) => p.y), ...valid.map((k) => k.y)];
		const yMin = Math.min(...ys);
		const yMax = Math.max(...ys);
		const ySpan = Math.max(1e-9, yMax - yMin) * 1.15;
		const yBase = yMin - (ySpan - (yMax - yMin)) / 2;
		const sx = (x: number) => PAD.l + ((x - x0) / Math.max(1e-9, x1 - x0)) * (W - PAD.l - PAD.r);
		const sy = (y: number) => H - PAD.b - ((y - yBase) / ySpan) * (H - PAD.t - PAD.b);
		const path = samples
			.map((p, i) => `${i === 0 ? 'M' : 'L'}${sx(p.x).toFixed(1)},${sy(p.y).toFixed(1)}`)
			.join(' ');
		const dots = valid.map((k) => ({ cx: sx(k.x), cy: sy(k.y) }));
		const mark =
			marker && marker.x >= x0 && marker.x <= x1
				? { cx: sx(marker.x), cy: sy(marker.y) }
				: null;
		return { path, dots, mark };
	});
</script>

<Card class="border shadow-none">
	<CardHeader class="border-b px-5 py-3.5">
		<div class="flex items-start justify-between gap-2">
			<div>
				<CardTitle class="text-sm font-semibold">{title}</CardTitle>
				<CardDescription class="text-xs">{description}</CardDescription>
			</div>
			<Badge variant="secondary" class="shrink-0 gap-1 text-[10px]">
				<Lock class="size-3" aria-hidden="true" />
				Spline luôn bật
			</Badge>
		</div>
	</CardHeader>

	<CardContent class="space-y-4 p-5">
		{#if plot}
			<figure class="rounded-lg border bg-muted/20 p-2">
				<svg viewBox={`0 0 ${W} ${H}`} class="h-36 w-full" role="img" aria-label={`Đồ thị spline ${summary?.label}`}>
					<path d={plot.path} fill="none" stroke="var(--primary)" stroke-width="2" />
					{#each plot.dots as d, i (i)}
						<circle cx={d.cx} cy={d.cy} r="3.5" fill="var(--card)" stroke="var(--foreground)" stroke-width="1.5" />
					{/each}
					{#if plot.mark}
						<circle cx={plot.mark.cx} cy={plot.mark.cy} r="5" fill="var(--primary)" />
					{/if}
				</svg>
				<figcaption class="flex flex-wrap items-center justify-between gap-2 px-1 pt-1 text-[11px] text-muted-foreground">
					<span>
						Miền nội suy: {formatX(summary!.domain[0])} → {formatX(summary!.domain[1])}
					</span>
					{#if marker}
						<span class="font-medium text-foreground">{marker.label}</span>
					{/if}
				</figcaption>
			</figure>
		{/if}

		{#if summary}
			<div class="space-y-2 rounded-lg border bg-muted/30 p-3 text-xs">
				<div class="flex flex-wrap items-center gap-1.5">
					<Badge variant="outline" class="font-mono">{summary.label}</Badge>
					<Badge variant="secondary">
						{summary.method === 'cubic-spline'
							? `Natural Cubic Spline · ${summary.segments.length} đoạn bậc 3`
							: '2 mốc → đoạn thẳng (cần ≥ 3 mốc cho spline bậc 3)'}
					</Badge>
					{#if summary.leaveOneOut}
						<Badge variant="outline">
							Sai số LOO: TB {summary.leaveOneOut.meanPercent.toFixed(2)}% · max {summary.leaveOneOut.maxPercent.toFixed(2)}%
						</Badge>
					{/if}
				</div>
				<p class="text-[11px] leading-relaxed text-muted-foreground">
					Sₖ(x) = aₖ + bₖ(x−xₖ) + cₖ(x−xₖ)² + dₖ(x−xₖ)³, điều kiện biên tự nhiên S″(x₀) = S″(xₙ) = 0.
					Hàm đi qua đúng mọi mốc; ngoài miền mốc không ngoại suy (kẹp tại mốc biên).
				</p>
			</div>
		{:else}
			<p class="rounded-lg border border-dashed p-4 text-center text-xs text-muted-foreground">
				{emptyNote}
			</p>
		{/if}
	</CardContent>
</Card>
