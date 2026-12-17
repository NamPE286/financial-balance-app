<script lang="ts">
	import { Badge } from '#lib/components/ui/badge/index.js';
	import { Button } from '#lib/components/ui/button/index.js';
	import {
		Table,
		TableBody,
		TableCell,
		TableHead,
		TableHeader,
		TableRow
	} from '#lib/components/ui/table/index.js';
	import ChartCanvas from './charts/ChartCanvas.svelte';
	import ReportChartCard from './charts/ReportChartCard.svelte';
	import { convergenceChart, errorPropagationChart } from './charts/report-charts.js';
	import {
		formatCompactVND,
		formatPercent,
		formatQuantity,
		formatScientific,
		formatVND,
		type FinancialAnalysisResult
	} from '#lib/finance';
	import type { RootFindingResult, RootMethod } from '#lib/math';

	interface Props {
		analysis: FinancialAnalysisResult;
	}

	let { analysis }: Props = $props();

	let selectedMethod: RootMethod = $state('newton');
	let comparison = $derived(analysis.quantityBreakEven.comparison);

	let methods = $derived.by((): { key: RootMethod; label: string; res: RootFindingResult }[] => {
		if (!comparison) return [];
		return [
			{ key: 'bisection', label: 'Chia đôi', res: comparison.bisection },
			{ key: 'secant', label: 'Dây cung', res: comparison.secant },
			{ key: 'newton', label: 'Newton-Raphson', res: comparison.newton }
		];
	});
	let selectedResult = $derived(comparison ? comparison[selectedMethod] : null);
	let fastest = $derived(
		methods.filter((m) => m.res.converged).sort((a, b) => a.res.iterations - b.res.iterations)[0] ?? null
	);
</script>

<div class="space-y-4">
	<!-- 1. Giải P(x) = 0 -->
	<ReportChartCard
		title="Tìm điểm hòa vốn"
	>
		{#if comparison}
			<div class="grid gap-5 lg:grid-cols-5">
				<div class="lg:col-span-3">
					<ChartCanvas
						class="h-72"
						label="Biểu đồ sai số theo số bước lặp của ba thuật toán tìm nghiệm"
						build={(t) => convergenceChart(comparison!, t)}
					/>
				</div>
				<div class="space-y-2 lg:col-span-2">
					{#each methods as m (m.key)}
						<div
							class={`rounded-lg border p-3 ${fastest?.key === m.key ? 'border-primary/50 bg-primary/5' : ''}`}
						>
							<div class="flex items-center justify-between gap-2">
								<span class="text-xs font-semibold">{m.label}</span>
								{#if !m.res.converged}
									<Badge variant="destructive" class="text-[10px]">Chưa hội tụ</Badge>
								{:else if fastest?.key === m.key}
									<Badge class="text-[10px]">Nhanh nhất</Badge>
								{/if}
							</div>
							<div class="mt-1.5 flex items-baseline justify-between gap-2">
								<span class="tabular-nums text-lg font-bold">{m.res.iterations} <span class="text-xs font-normal text-muted-foreground">bước</span></span>
								<span class="tabular-nums text-[11px] text-muted-foreground">
									Kết quả {m.res.root !== null ? `${formatQuantity(m.res.root)} sp` : '—'}
								</span>
							</div>
						</div>
					{/each}
				</div>
			</div>

			<div class="mt-5 space-y-2">
				<div class="flex flex-wrap items-center justify-between gap-2">
					<span class="text-xs font-medium">Bảng các bước lặp</span>
					<div class="flex gap-1.5" role="group" aria-label="Chọn thuật toán">
						{#each methods as m (m.key)}
							<Button
								type="button"
								size="xs"
								variant={selectedMethod === m.key ? 'default' : 'outline'}
								aria-pressed={selectedMethod === m.key}
								onclick={() => (selectedMethod = m.key)}
							>
								{m.label}
							</Button>
						{/each}
					</div>
				</div>

				{#if selectedResult && selectedResult.history.length > 0}
					<!-- svelte-ignore a11y_no_noninteractive_tabindex -->
					<div tabindex="0" role="region" aria-label="Bảng các bước lặp" class="responsive-table-region rounded-md border">
						<Table>
							<TableHeader class="sticky top-0 bg-muted">
								<TableRow>
									<TableHead class="w-16 text-xs">Bước</TableHead>
									<TableHead class="text-right text-xs">Sản lượng thử (sp)</TableHead>
									<TableHead class="text-right text-xs">Lợi nhuận tại đó</TableHead>
									<TableHead class="text-right text-xs">Mức thay đổi</TableHead>
								</TableRow>
							</TableHeader>
							<TableBody>
								{#each selectedResult.history as step (step.iteration)}
									<TableRow>
										<TableCell class="font-mono text-xs">{step.iteration}</TableCell>
										<TableCell class="text-right font-mono text-xs">{step.x.toFixed(5)}</TableCell>
										<TableCell class="text-right font-mono text-xs">{formatVND(step.fx)}</TableCell>
										<TableCell class="text-right font-mono text-xs">{formatScientific(step.error)}</TableCell>
									</TableRow>
								{/each}
							</TableBody>
						</Table>
					</div>
				{/if}
			</div>
		{/if}
	</ReportChartCard>

	<div class="grid items-start gap-4 lg:grid-cols-2">
		<!-- 2. Nội suy Spline & tối ưu -->
		<ReportChartCard
			title="Nội suy & tối ưu giá"
		>
			{#if analysis.demandSpline}
				{@const sp = analysis.demandSpline}
				<div class="space-y-3 text-xs">
					<div class="grid grid-cols-2 gap-2">
						<div class="rounded-md border p-2.5">
							<div class="text-[11px] text-muted-foreground">Điểm khảo sát</div>
							<div class="mt-0.5 tabular-nums text-sm font-semibold">{sp.knotCount}</div>
						</div>
						<div class="rounded-md border p-2.5">
							<div class="text-[11px] text-muted-foreground">Sai số kiểm chứng</div>
							<div class="mt-0.5 tabular-nums text-sm font-semibold">
								{sp.leaveOneOut ? `${sp.leaveOneOut.meanPercent.toFixed(2)}%` : '—'}
							</div>
						</div>
					</div>
					{#if analysis.priceBreakEven.optimalPrice !== null}
						<div class="rounded-md border border-profit/40 bg-emerald-50/60 p-3 dark:bg-emerald-500/10">
							<div class="text-[11px] text-muted-foreground">Giá bán tốt nhất</div>
							<div class="mt-1 text-xs">
								<strong>{formatVND(analysis.priceBreakEven.optimalPrice)}</strong> → bán ~{formatQuantity(
									Math.round(analysis.priceBreakEven.optimalQuantity ?? 0)
								)} sp → lợi nhuận <strong class="text-profit">{formatVND(analysis.priceBreakEven.maxProfit ?? 0)}</strong>
							</div>
						</div>
					{/if}
				</div>
			{:else}
				<p class="text-xs text-muted-foreground">
					Chưa có khảo sát giá.
				</p>
			{/if}
		</ReportChartCard>

		<!-- 3. Sai số truyền lan -->
		<ReportChartCard
			title="Sai số truyền lan"
			description={`±${formatCompactVND(analysis.errorPropagation.rssAbsoluteError)} · tối đa ±${formatCompactVND(analysis.errorPropagation.maxAbsoluteError)}`}
		>
			<ChartCanvas
				class="h-56"
				label="Biểu đồ đóng góp sai số của từng biến đầu vào"
				build={(t) => errorPropagationChart(analysis.errorPropagation.terms, t)}
			/>
		</ReportChartCard>
	</div>

	<!-- 4. Biên sai số theo sản phẩm -->
	{#if analysis.productResults.length > 0}
		<ReportChartCard
			title="Biên sai số theo sản phẩm"
		>
			<div class="-mx-5 overflow-x-auto">
				<Table class="min-w-[680px]">
					<TableHeader class="bg-muted/60">
						<TableRow>
							<TableHead class="px-5 text-xs">Sản phẩm</TableHead>
							<TableHead class="px-4 text-right text-xs">Giá bán</TableHead>
							<TableHead class="px-4 text-right text-xs">Sản lượng</TableHead>
							<TableHead class="px-4 text-right text-xs">Giá vốn</TableHead>
							<TableHead class="px-5 text-right text-xs">Sai số lãi đóng góp</TableHead>
						</TableRow>
					</TableHeader>
					<TableBody>
						{#each analysis.productResults.filter((p) => p.active) as prod (prod.id)}
							<TableRow>
								<TableCell class="px-5 text-xs font-medium">
									{prod.name}
								</TableCell>
								<TableCell class="px-4 text-right tabular-nums text-xs">±{formatPercent(prod.uncertainty.pricePercent)}</TableCell>
								<TableCell class="px-4 text-right tabular-nums text-xs">±{formatPercent(prod.uncertainty.quantityPercent)}</TableCell>
								<TableCell class="px-4 text-right tabular-nums text-xs">±{formatPercent(prod.uncertainty.unitCostPercent)}</TableCell>
								<TableCell class="px-5 text-right tabular-nums text-xs font-semibold">
									±{formatVND(prod.uncertainty.contributionError.rssAbsoluteError)}
								</TableCell>
							</TableRow>
						{/each}
					</TableBody>
				</Table>
			</div>
		</ReportChartCard>
	{/if}
</div>
