<script lang="ts">
	import { Button } from '#lib/components/ui/button/index.js';
	import ChartCanvas from './charts/ChartCanvas.svelte';
	import ReportChartCard from './charts/ReportChartCard.svelte';
	import {
		convergenceChart,
		evaluateSpline,
		importTrendChart,
		priceProfitChart,
		splineChart
	} from './charts/report-charts.js';
	import {
		formatCompactVND,
		formatPercent,
		formatQuantity,
		formatVND,
		type FinancialAnalysisResult,
		type FinancialScenarioInput
	} from '#lib/finance';
	import { Check, Sparkles, TrendingDown, TrendingUp } from '@lucide/svelte';

	/** Tab "Giá bán & Sản phẩm" của trang Báo cáo — chỉ hiển thị kết quả tính, không có ô nhập liệu */
	interface Props {
		scenario: FinancialScenarioInput;
		analysis: FinancialAnalysisResult;
		onApplyOptimalPrice: (optimalPrice: number) => void;
	}

	let { scenario = $bindable(), analysis, onApplyOptimalPrice }: Props = $props();

	let product = $derived(
		scenario.products.find((p) => p.id === scenario.selectedProductId) ?? scenario.products[0] ?? null
	);
	let productEval = $derived(
		product ? (analysis.productResults.find((r) => r.id === product.id) ?? null) : null
	);
	let suggestedPrice = $derived(
		analysis.priceBreakEven.optimalPrice !== null
			? Math.round(analysis.priceBreakEven.optimalPrice / 1000) * 1000
			: null
	);
	let costMarker = $derived.by(() => {
		const s = productEval?.costSpline;
		if (!s || !product?.adjustments.enabled) return null;
		const q = product.adjustments.batchQuantity;
		if (q < s.domain[0] || q > s.domain[1]) return null;
		return { x: q, y: evaluateSpline(s, q) };
	});
</script>

{#if !product || !productEval}
	<p class="rounded-lg border border-dashed p-8 text-center text-xs text-muted-foreground">
		Chưa có sản phẩm để phân tích.
	</p>
{:else}
	<div class="space-y-4">
		<!-- Chọn sản phẩm & hành động -->
		<div class="flex flex-wrap items-center justify-between gap-3 rounded-xl border bg-card px-4 py-3">
			<div class="flex flex-wrap items-center gap-2">
				<label for="report-product-switcher" class="text-xs font-medium text-muted-foreground">
					Sản phẩm
				</label>
				<select
					id="report-product-switcher"
					bind:value={scenario.selectedProductId}
					class="h-8 min-w-64 rounded-md border border-input bg-card px-2.5 text-xs font-semibold text-foreground"
				>
					{#each scenario.products as p (p.id)}
						<option value={p.id}>{p.name} · {p.sku}</option>
					{/each}
				</select>
				<span class="text-xs text-muted-foreground">
					Giá đang bán <strong class="tabular-nums text-foreground">{formatVND(product.price)}</strong>
				</span>
			</div>

			{#if suggestedPrice !== null}
				{#if Math.abs(suggestedPrice - product.price) < 500}
					<span class="inline-flex items-center gap-1.5 text-xs font-medium text-profit">
						<Check class="size-3.5" aria-hidden="true" />
						Đang bán ở mức giá tốt nhất
					</span>
				{:else}
					<Button type="button" size="sm" onclick={() => onApplyOptimalPrice(suggestedPrice!)}>
						<Sparkles class="size-3.5" aria-hidden="true" />
						Áp dụng giá đề xuất {formatVND(suggestedPrice)}
					</Button>
				{/if}
			{/if}
		</div>

		<!-- KPI của sản phẩm -->
		<div class="grid gap-px overflow-hidden rounded-xl border bg-border sm:grid-cols-2 xl:grid-cols-4">
			<div class="bg-card p-4">
				<div class="text-xs text-muted-foreground">Doanh thu / tháng</div>
				<div class="mt-1 tabular-nums text-lg font-bold">{formatVND(productEval.revenue)}</div>
				<div class="text-[11px] text-muted-foreground">
					{formatQuantity(Math.round(productEval.effectiveQuantity))} sp · {formatPercent(productEval.revenueSharePercent)} doanh thu cửa hàng
				</div>
			</div>
			<div class="bg-card p-4">
				<div class="text-xs text-muted-foreground">Giá vốn hàng bán</div>
				<div class="mt-1 tabular-nums text-lg font-bold">{formatVND(productEval.cogs)}</div>
				<div class="text-[11px] text-muted-foreground">
					{formatVND(productEval.effectiveUnitCost)} / sp
				</div>
			</div>
			<div class="bg-card p-4">
				<div class="text-xs text-muted-foreground">Chi phí riêng</div>
				<div class="mt-1 tabular-nums text-lg font-bold">{formatVND(productEval.directExpenses)}</div>
				<div class="text-[11px] text-muted-foreground">Vận chuyển lô nhập + phiếu chi riêng</div>
			</div>
			<div class="bg-card p-4">
				<div class="text-xs text-muted-foreground">Lãi đóng góp</div>
				<div
					class={`mt-1 tabular-nums text-lg font-bold ${productEval.netContribution >= 0 ? 'text-profit' : 'text-loss'}`}
				>
					{formatVND(productEval.netContribution)}
				</div>
				<div class="text-[11px] text-muted-foreground">
					Biên lãi gộp {formatPercent(productEval.grossMarginPercent)} · hòa vốn khi bán
					{productEval.breakEvenQuantity !== null
						? `${formatQuantity(Math.ceil(productEval.breakEvenQuantity))} sp`
						: '—'}
				</div>
			</div>
		</div>

		<!-- Lợi nhuận theo giá bán -->
		{#if productEval.demandSpline && analysis.priceBreakEven.enabled}
			<ReportChartCard
				title="Lợi nhuận theo giá bán"
			>
				<ChartCanvas
					class="h-80"
					label="Biểu đồ lợi nhuận và sức mua theo giá bán"
					build={(t) => priceProfitChart(analysis, product.price, product.demandSamples, t)}
				/>
				{#snippet footer()}
					<div class="flex flex-wrap gap-x-6 gap-y-1">
						{#if analysis.priceBreakEven.profitableRange}
							<span>
								Có lãi khi giá trong khoảng
								<strong class="text-foreground">
									{formatVND(analysis.priceBreakEven.profitableRange[0])} – {formatVND(
										analysis.priceBreakEven.profitableRange[1]
									)}
								</strong>
							</span>
						{/if}
						{#if analysis.priceBreakEven.optimalPrice !== null && analysis.priceBreakEven.maxProfit !== null}
							<span>
								Giá tốt nhất
								<strong class="text-foreground">{formatVND(analysis.priceBreakEven.optimalPrice)}</strong>
								→ bán ~{formatQuantity(Math.round(analysis.priceBreakEven.optimalQuantity ?? 0))} sp, lợi nhuận cửa hàng
								<strong class="text-profit">{formatVND(analysis.priceBreakEven.maxProfit)}</strong>
								<span class="text-muted-foreground">
									({analysis.priceBreakEven.maxProfit - analysis.profit >= 0 ? '+' : ''}{formatCompactVND(
										analysis.priceBreakEven.maxProfit - analysis.profit
									)} so với hiện tại)
								</span>
							</span>
						{/if}
					</div>
				{/snippet}
			</ReportChartCard>
		{:else}
			<div class="rounded-xl border border-dashed bg-card p-6 text-center text-xs text-muted-foreground">
				Chưa có khảo sát giá cho sản phẩm này.
			</div>
		{/if}

		<div class="grid items-start gap-4 lg:grid-cols-2">
			<ReportChartCard
				title="Sức mua theo giá bán"
			>
				{#if productEval.demandSpline}
					{@const ds = productEval.demandSpline}
					<ChartCanvas
						class="h-64"
						label="Đồ thị nội suy spline sức mua theo giá bán"
						build={(t) =>
							splineChart(
								{
									summary: ds,
									knots: product.demandSamples,
									marker: { x: product.price, y: productEval.effectiveQuantity },
									markerLabel: 'Giá đang bán',
									curveLabel: 'Đường spline',
									xTitle: 'Giá bán (₫)',
									yTitle: 'Bán được (sp/tháng)',
									formatX: formatCompactVND,
									formatY: (v) => formatQuantity(Math.round(v)),
									color: 'violet'
								},
								t
							)}
					/>
				{:else}
					<p class="py-10 text-center text-xs text-muted-foreground">
						Chưa có khảo sát giá.
					</p>
				{/if}
				{#snippet footer()}
					{#if productEval.demandSpline?.leaveOneOut}
						Sai số kiểm chứng TB
						<strong class="text-foreground">{productEval.demandSpline.leaveOneOut.meanPercent.toFixed(2)}%</strong>
						· lớn nhất {productEval.demandSpline.leaveOneOut.maxPercent.toFixed(2)}%
					{:else}
						—
					{/if}
				{/snippet}
			</ReportChartCard>

			<ReportChartCard
				title="Giá nhập theo cỡ lô"
			>
				{#if productEval.costSpline}
					{@const cs = productEval.costSpline}
					<ChartCanvas
						class="h-64"
						label="Đồ thị nội suy spline đơn giá nhập theo cỡ lô"
						build={(t) =>
							splineChart(
								{
									summary: cs,
									knots: product.wholesaleTiers,
									marker: costMarker,
									markerLabel: 'Cỡ lô đang dùng',
									curveLabel: 'Đường spline',
									xTitle: 'Số lượng mỗi lô (sp)',
									yTitle: 'Đơn giá nhập (₫)',
									formatX: (v) => formatQuantity(Math.round(v)),
									formatY: formatCompactVND,
									color: 'orange'
								},
								t
							)}
					/>
				{:else}
					<p class="py-10 text-center text-xs text-muted-foreground">
						Chưa có bảng giá sỉ.
					</p>
				{/if}
				{#snippet footer()}
					{#if productEval.costSpline?.leaveOneOut}
						Sai số kiểm chứng TB
						<strong class="text-foreground">{productEval.costSpline.leaveOneOut.meanPercent.toFixed(2)}%</strong>
					{:else}
						—
					{/if}
				{/snippet}
			</ReportChartCard>

			<ReportChartCard
				class={analysis.priceBreakEven.comparisons.length > 0 ? '' : 'lg:col-span-2'}
				title="Xu hướng giá nhập"
			>
				{#if product.importBatches.length >= 2}
					<ChartCanvas
						class="h-64"
						label="Biểu đồ xu hướng đơn giá nhập theo lô"
						build={(t) =>
							importTrendChart(
								product.importBatches.map((b) => ({ unitCost: b.unitCost })),
								productEval.inventory.importCostSlope,
								productEval.inventory.predictedNextImportCost,
								t
							)}
					/>
				{:else}
					<p class="py-10 text-center text-xs text-muted-foreground">Chưa đủ phiếu nhập.</p>
				{/if}
				{#snippet footer()}
					{#if productEval.inventory.predictedNextImportCost !== null}
						<span class="inline-flex flex-wrap items-center gap-1.5">
							Dự báo lô tới
							<strong class="text-foreground">{formatVND(productEval.inventory.predictedNextImportCost)}/sp</strong>
							{#if (productEval.inventory.importCostSlope ?? 0) > 0}
								<TrendingUp class="size-3.5 text-loss" aria-hidden="true" />
								<span>tăng ~{formatVND(productEval.inventory.importCostSlope ?? 0)} mỗi lô</span>
							{:else if (productEval.inventory.importCostSlope ?? 0) < 0}
								<TrendingDown class="size-3.5 text-profit" aria-hidden="true" />
								<span>giảm ~{formatVND(Math.abs(productEval.inventory.importCostSlope ?? 0))} mỗi lô</span>
							{/if}
						</span>
					{:else}
						Giá vốn bình quân hiện tại {formatVND(productEval.inventory.weightedAverageUnitCost)}/sp.
					{/if}
				{/snippet}
			</ReportChartCard>

			{#if analysis.priceBreakEven.comparisons.length > 0}
				{@const cmp = analysis.priceBreakEven.comparisons[0]}
				<ReportChartCard
					title="Hội tụ khi tìm giá hòa vốn"
				>
					<ChartCanvas
						class="h-64"
						label="Biểu đồ tốc độ hội tụ khi tìm giá hòa vốn"
						build={(t) => convergenceChart(cmp, t)}
					/>
					{#snippet footer()}
						Nghiệm giá hòa vốn
						<strong class="text-foreground">{cmp.newton.root !== null ? formatVND(cmp.newton.root) : '—'}</strong>:
						Newton cần {cmp.newton.iterations} bước, Dây cung {cmp.secant.iterations} bước, Chia đôi {cmp.bisection.iterations} bước.
					{/snippet}
				</ReportChartCard>
			{/if}
		</div>

		<!-- Độ tin cậy của kết quả -->
		<ReportChartCard
			title="Biên sai số"
		>
			<div class="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
				{#each [
					{ label: 'Giá bán', value: `±${productEval.uncertainty.pricePercent.toFixed(1)}%` },
					{ label: 'Sản lượng', value: `±${productEval.uncertainty.quantityPercent.toFixed(1)}%` },
					{ label: 'Giá vốn', value: `±${productEval.uncertainty.unitCostPercent.toFixed(1)}%` },
					{ label: 'Lãi đóng góp (thống kê)', value: `±${formatCompactVND(productEval.uncertainty.contributionError.rssAbsoluteError)}` },
					{ label: 'Lãi đóng góp (tệ nhất)', value: `±${formatCompactVND(productEval.uncertainty.contributionError.maxAbsoluteError)}` }
				] as tile (tile.label)}
					<div class="rounded-lg border bg-muted/30 p-3">
						<div class="text-[11px] text-muted-foreground">{tile.label}</div>
						<div class="mt-0.5 tabular-nums text-base font-bold">{tile.value}</div>
					</div>
				{/each}
			</div>
		</ReportChartCard>
	</div>
{/if}
