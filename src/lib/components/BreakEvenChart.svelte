<script lang="ts">
	import { Badge } from '#lib/components/ui/badge/index.js';
	import { Button } from '#lib/components/ui/button/index.js';
	import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '#lib/components/ui/card/index.js';
	import {
		computeBreakEvenChartLayout,
		computePriceChartLayout,
		formatCompactVND,
		formatQuantity,
		formatVND,
		type FinancialAnalysisResult,
		type FinancialScenarioInput
	} from '#lib/finance';
	import { Sparkles } from '@lucide/svelte';

	interface Props {
		scenario: FinancialScenarioInput;
		analysis: FinancialAnalysisResult;
		mode?: 'both' | 'quantity' | 'price';
		onApplyOptimalPrice: (optimalPrice: number) => void;
	}

	let { scenario, analysis, mode = 'both', onApplyOptimalPrice }: Props = $props();

	let selectedProduct = $derived(
		scenario.products.find((p) => p.id === scenario.selectedProductId) ?? scenario.products[0] ?? null
	);

	let beLayout = $derived(
		computeBreakEvenChartLayout(
			analysis.quantitySeries,
			analysis.effectiveQuantity,
			analysis.quantityBreakEven.breakEvenQuantity,
			analysis.weightedAveragePrice
		)
	);

	let priceLayout = $derived(
		analysis.priceBreakEven.enabled && analysis.priceSeries.length > 0 && selectedProduct
			? computePriceChartLayout(
					analysis.priceSeries,
					selectedProduct.price,
					analysis.priceBreakEven.optimalPrice,
					analysis.priceBreakEven.maxProfit,
					analysis.priceBreakEven.roots,
					selectedProduct.demandSamples
				)
			: null
	);
</script>

<div class="grid gap-4">
	{#if mode === 'both' || mode === 'quantity'}
		<!-- BIỂU ĐỒ 1: CÁN CÂN DOANH THU R(x), CHI PHÍ C(x) & ĐIỂM HÒA VỐN x* -->
		<Card class="border shadow-none">
		<CardHeader class="pb-2">
			<div class="flex flex-wrap items-center justify-between gap-2">
				<div>
					<CardTitle class="text-sm">Biểu đồ Cán cân & Điểm hòa vốn theo sản lượng (x)</CardTitle>
					<CardDescription class="text-xs">
						Giao điểm giữa Doanh thu R(x) và Tổng chi phí C(x) là điểm cân bằng tài chính P = 0
					</CardDescription>
				</div>
				<div class="flex flex-wrap items-center gap-3 text-[11px]">
					<span class="inline-flex items-center gap-1.5">
						<span class="size-2.5 rounded-full bg-[var(--chart-1)]"></span>
						Doanh thu R(x)
					</span>
					<span class="inline-flex items-center gap-1.5">
						<span class="size-2.5 rounded-full bg-[var(--chart-2)]"></span>
						Tổng chi phí C(x)
					</span>
					<span class="inline-flex items-center gap-1.5">
						<span class="size-2.5 rounded-full bg-[var(--chart-3)]"></span>
						Lợi nhuận P(x)
					</span>
				</div>
			</div>
		</CardHeader>

		<CardContent>
			{#if analysis.quantitySeries.length === 0}
				<div class="rounded-lg border border-dashed py-10 text-center text-xs text-muted-foreground">
					Chưa có dữ liệu sản phẩm để vẽ biểu đồ điểm hòa vốn.
				</div>
			{:else}
			<svg
				viewBox={`0 0 ${beLayout.dimensions.width} ${beLayout.dimensions.height}`}
				class="h-auto w-full select-none overflow-visible"
				role="img"
				aria-label="Biểu đồ đường doanh thu, tổng chi phí và lợi nhuận theo sản lượng"
			>
				<!-- Lưới ngang & trục Y -->
				{#each beLayout.yTicks as tick (tick.pos)}
					<line
						x1={beLayout.dimensions.padLeft}
						y1={tick.pos}
						x2={beLayout.dimensions.width - beLayout.dimensions.padRight}
						y2={tick.pos}
						class="stroke-border"
						stroke-dasharray="3 3"
						stroke-width="1"
					/>
					<text
						x={beLayout.dimensions.padLeft - 8}
						y={tick.pos + 3}
						text-anchor="end"
						class="fill-muted-foreground text-[10px]"
					>
						{formatCompactVND(tick.value)}
					</text>
				{/each}

				<!-- Đường 0 (hòa vốn lợi nhuận) -->
				<line
					x1={beLayout.dimensions.padLeft}
					y1={beLayout.zeroLineY}
					x2={beLayout.dimensions.width - beLayout.dimensions.padRight}
					y2={beLayout.zeroLineY}
					class="stroke-foreground/40"
					stroke-width="1.2"
				/>

				<!-- Trục X ticks -->
				{#each beLayout.xTicks as tick (tick.pos)}
					<text
						x={tick.pos}
						y={beLayout.dimensions.height - 16}
						text-anchor="middle"
						class="fill-muted-foreground text-[10px]"
					>
						{formatQuantity(Math.round(tick.value))}
					</text>
				{/each}
				<text
					x={(beLayout.dimensions.padLeft + beLayout.dimensions.width - beLayout.dimensions.padRight) / 2}
					y={beLayout.dimensions.height - 2}
					text-anchor="middle"
					class="fill-muted-foreground text-[10px] font-medium"
				>
					Sản lượng tiêu thụ x (sản phẩm/tháng)
				</text>

				<!-- Các đường cong R(x), C(x), P(x) -->
				<path
					d={beLayout.profitPath}
					fill="none"
					stroke="var(--chart-3)"
					stroke-width="1.8"
					stroke-dasharray="5 3"
				/>
				<path d={beLayout.costPath} fill="none" stroke="var(--chart-2)" stroke-width="2.4" />
				<path d={beLayout.revenuePath} fill="none" stroke="var(--chart-1)" stroke-width="2.4" />

				<!-- Đánh dấu sản lượng hiện tại -->
				<line
					x1={beLayout.currentMarker.x}
					y1={beLayout.dimensions.padTop}
					x2={beLayout.currentMarker.x}
					y2={beLayout.dimensions.height - beLayout.dimensions.padBottom}
					class="stroke-primary/45"
					stroke-dasharray="4 4"
					stroke-width="1.2"
				/>
				<circle
					cx={beLayout.currentMarker.x}
					cy={beLayout.currentMarker.yRev}
					r="4"
					fill="var(--chart-1)"
					class="stroke-background"
					stroke-width="1.5"
				/>
				<circle
					cx={beLayout.currentMarker.x}
					cy={beLayout.currentMarker.yCost}
					r="4"
					fill="var(--chart-2)"
					class="stroke-background"
					stroke-width="1.5"
				/>
				<text
					x={beLayout.currentMarker.x}
					y={beLayout.dimensions.padTop - 6}
					text-anchor="middle"
					class="fill-foreground text-[10px] font-semibold"
				>
					Dự kiến: {formatQuantity(Math.round(beLayout.currentMarker.quantity))} sp
				</text>

				<!-- Đánh dấu điểm hòa vốn x* -->
				{#if beLayout.breakEvenMarker}
					<line
						x1={beLayout.breakEvenMarker.x}
						y1={beLayout.breakEvenMarker.y}
						x2={beLayout.breakEvenMarker.x}
						y2={beLayout.dimensions.height - beLayout.dimensions.padBottom}
						stroke="var(--chart-4)"
						stroke-dasharray="2 2"
						stroke-width="1.5"
					/>
					<circle
						cx={beLayout.breakEvenMarker.x}
						cy={beLayout.breakEvenMarker.y}
						r="6"
						fill="var(--chart-4)"
						class="stroke-background"
						stroke-width="2"
					/>
					<text
						x={Math.min(beLayout.dimensions.width - 95, Math.max(beLayout.dimensions.padLeft + 10, beLayout.breakEvenMarker.x + 8))}
						y={Math.max(beLayout.dimensions.padTop + 14, beLayout.breakEvenMarker.y - 10)}
						class="fill-foreground text-[10px] font-bold"
					>
						Hòa vốn x* = {formatQuantity(Math.ceil(beLayout.breakEvenMarker.value))} sp
					</text>
				{/if}
			</svg>
			{/if}
		</CardContent>
	</Card>
	{/if}

	<!-- BIỂU ĐỒ 2: LỢI NHUẬN P(p) & HÀM CẦU D(p) THEO GIÁ BÁN -->
	{#if (mode === 'both' || mode === 'price') && priceLayout}
		<Card class="border shadow-none">
			<CardHeader class="pb-2">
				<div class="flex flex-wrap items-center justify-between gap-2">
					<div>
						<CardTitle class="text-sm">
							Lợi nhuận P(p) & Đường cầu x = D(p) theo giá bán
						</CardTitle>
						<CardDescription class="text-xs">
							Tìm khoảng giá hòa vốn [p_min, p_max] và giá bán tối ưu p* (Golden Section Search)
						</CardDescription>
					</div>

					{#if analysis.priceBreakEven.optimalPrice !== null}
						<Button
							type="button"
							size="xs"
							variant="secondary"
							onclick={() => onApplyOptimalPrice(Math.round(analysis.priceBreakEven.optimalPrice! / 1000) * 1000)}
						>
							<Sparkles class="size-3" aria-hidden="true" />
							Áp dụng p* = {formatVND(analysis.priceBreakEven.optimalPrice)}
						</Button>
					{/if}
				</div>
			</CardHeader>

			<CardContent class="space-y-3">
				<div class="flex flex-wrap items-center gap-2 text-xs">
					{#if analysis.priceBreakEven.profitableRange}
						<Badge variant="outline">
							Khoảng giá có lãi: {formatVND(analysis.priceBreakEven.profitableRange[0])} – {formatVND(
								analysis.priceBreakEven.profitableRange[1]
							)}
						</Badge>
					{/if}
					{#if analysis.priceBreakEven.optimalPrice !== null && analysis.priceBreakEven.maxProfit !== null}
						<Badge variant="secondary">
							Lợi nhuận cực đại: {formatVND(analysis.priceBreakEven.maxProfit)} tại p* = {formatVND(
								analysis.priceBreakEven.optimalPrice
							)}
						</Badge>
					{/if}
				</div>

				<svg
					viewBox={`0 0 ${priceLayout.dimensions.width} ${priceLayout.dimensions.height}`}
					class="h-auto w-full select-none overflow-visible"
					role="img"
					aria-label="Biểu đồ lợi nhuận và đường cầu theo mức giá bán"
				>
					{#each priceLayout.yTicks as tick (tick.pos)}
						<line
							x1={priceLayout.dimensions.padLeft}
							y1={tick.pos}
							x2={priceLayout.dimensions.width - priceLayout.dimensions.padRight}
							y2={tick.pos}
							class="stroke-border"
							stroke-dasharray="3 3"
							stroke-width="1"
						/>
						<text
							x={priceLayout.dimensions.padLeft - 8}
							y={tick.pos + 3}
							text-anchor="end"
							class="fill-muted-foreground text-[10px]"
						>
							{formatCompactVND(tick.value)}
						</text>
					{/each}

					<!-- Trục P = 0 -->
					<line
						x1={priceLayout.dimensions.padLeft}
						y1={priceLayout.zeroLineY}
						x2={priceLayout.dimensions.width - priceLayout.dimensions.padRight}
						y2={priceLayout.zeroLineY}
						class="stroke-foreground/45"
						stroke-width="1.2"
					/>

					{#each priceLayout.xTicks as tick (tick.pos)}
						<text
							x={tick.pos}
							y={priceLayout.dimensions.height - 16}
							text-anchor="middle"
							class="fill-muted-foreground text-[10px]"
						>
							{formatCompactVND(tick.value)}
						</text>
					{/each}
					<text
						x={(priceLayout.dimensions.padLeft + priceLayout.dimensions.width - priceLayout.dimensions.padRight) / 2}
						y={priceLayout.dimensions.height - 2}
						text-anchor="middle"
						class="fill-muted-foreground text-[10px] font-medium"
					>
						Giá bán sản phẩm p (VND) · Đường nét đứt: sản lượng D(p) nội suy spline
					</text>

					<!-- Vùng diện tích dưới đường lợi nhuận -->
					<path d={priceLayout.profitAreaPath} fill="var(--chart-3)" opacity="0.1" />

					<!-- Đường cầu D(p) chuẩn hóa & điểm mẫu khảo sát -->
					<path
						d={priceLayout.demandPath}
						fill="none"
						stroke="var(--chart-5)"
						stroke-width="1.6"
						stroke-dasharray="4 3"
					/>
					{#each priceLayout.sampleDots as dot, i (i)}
						<circle cx={dot.x} cy={dot.y} r="3.5" fill="var(--chart-5)" opacity="0.85" />
					{/each}

					<!-- Đường lợi nhuận P(p) -->
					<path
						d={priceLayout.profitPath}
						fill="none"
						stroke="var(--chart-3)"
						stroke-width="2.5"
					/>

					<!-- Giá bán hiện tại -->
					<line
						x1={priceLayout.currentPriceX}
						y1={priceLayout.dimensions.padTop}
						x2={priceLayout.currentPriceX}
						y2={priceLayout.dimensions.height - priceLayout.dimensions.padBottom}
						class="stroke-primary/50"
						stroke-dasharray="4 4"
						stroke-width="1.2"
					/>

					<!-- Các nghiệm hòa vốn theo giá -->
					{#each priceLayout.rootMarkers as rm, i (i)}
						<circle
							cx={rm.x}
							cy={rm.y}
							r="4.5"
							fill="var(--chart-4)"
							class="stroke-background"
							stroke-width="1.5"
						/>
					{/each}

					<!-- Điểm tối ưu p* -->
					{#if priceLayout.optimalMarker}
						<circle
							cx={priceLayout.optimalMarker.x}
							cy={priceLayout.optimalMarker.y}
							r="6"
							fill="var(--chart-1)"
							class="stroke-background"
							stroke-width="2"
						/>
						<text
							x={priceLayout.optimalMarker.x}
							y={Math.max(priceLayout.dimensions.padTop + 10, priceLayout.optimalMarker.y - 10)}
							text-anchor="middle"
							class="fill-foreground text-[10px] font-bold"
						>
							Tối ưu p* = {formatCompactVND(priceLayout.optimalMarker.price)}
						</text>
					{/if}
				</svg>
			</CardContent>
		</Card>
	{/if}
</div>
