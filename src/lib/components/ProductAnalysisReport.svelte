<script lang="ts">
	import { Badge } from '#lib/components/ui/badge/index.js';
	import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '#lib/components/ui/card/index.js';
	import { Label } from '#lib/components/ui/label/index.js';
	import {
		Table,
		TableBody,
		TableCell,
		TableHead,
		TableHeader,
		TableRow
	} from '#lib/components/ui/table/index.js';
	import BreakEvenChart from './BreakEvenChart.svelte';
	import SplinePlotCard from './SplinePlotCard.svelte';
	import {
		formatPercent,
		formatQuantity,
		formatScientific,
		formatVND,
		type FinancialAnalysisResult,
		type FinancialScenarioInput
	} from '#lib/finance';
	import { TrendingDown, TrendingUp } from '@lucide/svelte';

	/**
	 * Phân tích Phương pháp tính cho từng sản phẩm — CHỈ hiển thị trong trang Báo cáo tài chính
	 * (các trang nhập liệu không chứa số liệu tính toán hay biểu đồ).
	 */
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
	let productCostCount = $derived(
		product ? scenario.costItems.filter((c) => c.productId === product.id).length : 0
	);
</script>

{#if !product || !productEval}
	<p class="rounded-lg border border-dashed p-8 text-center text-xs text-muted-foreground">
		Chưa có sản phẩm để phân tích. Hãy nhập sản phẩm hoặc nạp dữ liệu mẫu.
	</p>
{:else}
	<div class="space-y-4">
		<Card class="border shadow-none">
			<CardContent class="flex flex-wrap items-center gap-3 px-5 py-3.5">
				<Label for="report-product-switcher" class="text-xs text-muted-foreground">Sản phẩm phân tích:</Label>
				<select
					id="report-product-switcher"
					bind:value={scenario.selectedProductId}
					class="h-8 rounded-md border border-input bg-card px-2.5 text-xs font-semibold text-foreground"
				>
					{#each scenario.products as p (p.id)}
						<option value={p.id}>{p.sku} — {p.name}</option>
					{/each}
				</select>
			</CardContent>
		</Card>

		<!-- 4 chỉ số tài chính của riêng sản phẩm -->
		<Card class="border shadow-none">
			<CardContent class="p-0">
				<div class="grid divide-y sm:grid-cols-2 sm:divide-y-0 xl:grid-cols-4 xl:divide-x">
					<div class="p-4">
						<div class="text-xs text-muted-foreground">Doanh thu dự kiến (Rᵢ)</div>
						<div class="mt-1 tabular-nums text-lg font-bold text-primary">
							{formatVND(productEval.revenue)}
						</div>
						<div class="text-[11px] text-muted-foreground">
							Chiếm {formatPercent(productEval.revenueSharePercent)} tổng DT cửa hàng
						</div>
					</div>
					<div class="p-4">
						<div class="text-xs text-muted-foreground">Giá vốn hàng bán (COGS)</div>
						<div class="mt-1 tabular-nums text-lg font-bold">
							{formatVND(productEval.cogs)}
						</div>
						<div class="text-[11px] text-muted-foreground">
							Đơn giá vốn hiệu dụng: {formatVND(productEval.effectiveUnitCost)}/sp
						</div>
					</div>
					<div class="p-4">
						<div class="text-xs text-muted-foreground">Chi phí trực tiếp của SP</div>
						<div class="mt-1 tabular-nums text-lg font-bold">
							{formatVND(productEval.directExpenses)}
						</div>
						<div class="text-[11px] text-muted-foreground">
							Gồm phí VC lô nhập + {productCostCount} phiếu chi riêng
						</div>
					</div>
					<div class="p-4">
						<div class="text-xs text-muted-foreground">Đóng góp ròng · Hòa vốn xᵢ*</div>
						<div
							class={`mt-1 tabular-nums text-lg font-bold ${
								productEval.netContribution >= 0 ? 'text-profit' : 'text-loss'
							}`}
						>
							{formatVND(productEval.netContribution)}
						</div>
						<div class="text-[11px] text-muted-foreground">
							Biên lãi gộp {formatPercent(productEval.grossMarginPercent)} · xᵢ* =
							{productEval.breakEvenQuantity !== null
								? `${formatQuantity(Math.ceil(productEval.breakEvenQuantity))} sp`
								: '—'}
						</div>
					</div>
				</div>
			</CardContent>
		</Card>

		<!-- Dự báo xu hướng giá vốn nhập từ các lượt nhập hàng (Bình phương tối thiểu) -->
		<Card class="border shadow-none">
			<CardHeader class="border-b px-5 py-3.5">
				<CardTitle class="text-sm font-semibold">
					1. Dự báo xu hướng đơn giá nhập (Bình phương tối thiểu trên chuỗi phiếu nhập)
				</CardTitle>
				<CardDescription class="text-xs">
					Khớp đường thẳng hồi quy theo thứ tự các lượt nhập hàng để dự báo đơn giá nhập lô kế tiếp
				</CardDescription>
			</CardHeader>
			<CardContent class="grid gap-4 p-5 sm:grid-cols-3 text-xs">
				<div class="rounded-lg border bg-muted/30 p-3.5">
					<div class="text-[11px] text-muted-foreground">Giá vốn BQ gia quyền hiện tại</div>
					<div class="mt-1 tabular-nums text-base font-bold">
						{formatVND(productEval.inventory.weightedAverageUnitCost)}/sp
					</div>
				</div>
				<div class="rounded-lg border bg-muted/30 p-3.5">
					<div class="text-[11px] text-muted-foreground">Dự báo đơn giá nhập lô kế tiếp</div>
					<div class="mt-1 flex items-center gap-1.5 tabular-nums text-base font-bold">
						{#if productEval.inventory.predictedNextImportCost !== null}
							<span>{formatVND(productEval.inventory.predictedNextImportCost)}/sp</span>
							{#if (productEval.inventory.importCostSlope ?? 0) > 0}
								<TrendingUp class="size-4 text-loss" aria-hidden="true" />
							{:else if (productEval.inventory.importCostSlope ?? 0) < 0}
								<TrendingDown class="size-4 text-profit" aria-hidden="true" />
							{/if}
						{:else}
							<span class="text-xs font-normal text-muted-foreground">Cần ≥ 2 lượt nhập hàng</span>
						{/if}
					</div>
				</div>
				<div class="rounded-lg border bg-muted/30 p-3.5">
					<div class="text-[11px] text-muted-foreground">Hệ số góc xu hướng (độ dốc)</div>
					<div class="mt-1 tabular-nums text-base font-bold">
						{#if productEval.inventory.importCostSlope !== null}
							{productEval.inventory.importCostSlope >= 0 ? '+' : ''}{formatVND(
								productEval.inventory.importCostSlope
							)}/lượt
						{:else}
							—
						{/if}
					</div>
				</div>
			</CardContent>
		</Card>

		<!-- Nội suy Spline (luôn bật) cho hàm sản lượng D(p) và hàm giá vốn c(Q) -->
		<div class="grid items-start gap-4 lg:grid-cols-2">
			<SplinePlotCard
				title="2. Hàm sản lượng x = D(p) & doanh thu R(p) = p·D(p)"
				description="Nội suy Natural Cubic Spline qua các mốc bán hàng (giá bán → sản lượng/tháng)"
				knots={product.demandSamples}
				summary={productEval.demandSpline}
				marker={productEval.demandSpline
					? {
							x: product.price,
							y: productEval.effectiveQuantity,
							label: `D(${formatVND(product.price)}) = ${formatQuantity(productEval.effectiveQuantity)} sp`
						}
					: null}
				emptyNote={productEval.demandNote ??
					'Chưa đủ 2 mốc bán hàng (nhập ở trang Thông tin sản phẩm → tab Mốc nội suy): đang dùng sản lượng dự kiến nhập tay.'}
				formatX={formatVND}
			/>

			<SplinePlotCard
				title="3. Hàm giá vốn c(Q) theo quy mô lô nhập"
				description="Nội suy Natural Cubic Spline qua các mốc chiết khấu nhập (số lượng lô → đơn giá nhập)"
				knots={product.wholesaleTiers}
				summary={productEval.costSpline}
				marker={null}
				emptyNote={`Chưa đủ 2 mốc giá vốn: đang dùng giá vốn bình quân gia quyền từ tồn đầu & phiếu nhập (${formatVND(
					productEval.inventory.weightedAverageUnitCost
				)}/sp).`}
				formatX={formatQuantity}
			/>
		</div>

		<!-- Biểu đồ P(p) & D(p) + Bảng so sánh nghiệm giá hòa vốn -->
		{#if productEval.demandSpline}
			<BreakEvenChart {scenario} {analysis} mode="price" {onApplyOptimalPrice} />

			{#if analysis.priceBreakEven.comparisons.length > 0}
				{@const firstPriceComp = analysis.priceBreakEven.comparisons[0]}
				<Card class="border shadow-none">
					<CardHeader class="border-b px-5 py-3.5">
						<CardTitle class="text-sm font-semibold">
							4. Kiểm chứng giải PT phi tuyến theo giá bán P(p) = 0
						</CardTitle>
						<CardDescription class="text-xs">
							So sánh tốc độ hội tụ tìm ngưỡng giá hòa vốn cho {product.name}
						</CardDescription>
					</CardHeader>
					<CardContent class="p-0">
						<div class="overflow-x-auto">
							<Table>
								<TableHeader class="bg-muted/70">
									<TableRow>
										<TableHead class="px-4 text-xs">Phương pháp</TableHead>
										<TableHead class="px-4 text-right text-xs">Nghiệm giá p*</TableHead>
										<TableHead class="px-4 text-right text-xs">Số bước lặp</TableHead>
										<TableHead class="px-4 text-right text-xs">|P(p*)|</TableHead>
										<TableHead class="px-4 text-right text-xs">Trạng thái</TableHead>
									</TableRow>
								</TableHeader>
								<TableBody>
									{#each [
										{ label: 'Chia đôi (Bisection)', r: firstPriceComp.bisection },
										{ label: 'Dây cung (Secant)', r: firstPriceComp.secant },
										{ label: 'Newton-Raphson', r: firstPriceComp.newton }
									] as row (row.label)}
										<TableRow>
											<TableCell class="px-4 text-xs font-medium">{row.label}</TableCell>
											<TableCell class="px-4 text-right font-mono text-xs">
												{row.r.root !== null ? formatVND(row.r.root) : '—'}
											</TableCell>
											<TableCell class="px-4 text-right font-mono text-xs">{row.r.iterations}</TableCell>
											<TableCell class="px-4 text-right font-mono text-xs">
												{row.r.fx !== null ? formatScientific(Math.abs(row.r.fx)) : '—'}
											</TableCell>
											<TableCell class="px-4 text-right">
												<Badge variant={row.r.converged ? 'secondary' : 'destructive'}>
													{row.r.converged ? 'Hội tụ' : 'Chưa hội tụ'}
												</Badge>
											</TableCell>
										</TableRow>
									{/each}
								</TableBody>
							</Table>
						</div>
					</CardContent>
				</Card>
			{/if}
		{/if}

		<!-- 5. Biên độ sai số tự động tính toán & Sai số truyền lan của riêng sản phẩm -->
		<Card class="border shadow-none">
			<CardHeader class="border-b px-5 py-3.5">
				<CardTitle class="text-sm font-semibold">
					5. Biên độ sai số tự tính toán & Sai số truyền lan cho {product.name}
				</CardTitle>
				<CardDescription class="text-xs">
					Tự động suy ra từ hệ số biến thiên (CV) của chuỗi phiếu nhập & sai số bỏ-1-mốc (LOO) của spline D(p)
				</CardDescription>
			</CardHeader>
			<CardContent class="space-y-4 p-5 text-xs">
				<div class="grid gap-3 sm:grid-cols-3">
					<div class="rounded-lg border bg-muted/30 p-3">
						<div class="text-[11px] text-muted-foreground">Biên sai số giá bán Δpᵢ</div>
						<div class="mt-0.5 font-mono text-base font-bold">
							±{productEval.uncertainty.pricePercent.toFixed(2)}%
						</div>
						<div class="mt-0.5 text-[10px] text-muted-foreground">
							{productEval.uncertainty.priceSource}
						</div>
					</div>
					<div class="rounded-lg border bg-muted/30 p-3">
						<div class="text-[11px] text-muted-foreground">Biên sai số sản lượng Δxᵢ</div>
						<div class="mt-0.5 font-mono text-base font-bold">
							±{productEval.uncertainty.quantityPercent.toFixed(2)}%
						</div>
						<div class="mt-0.5 text-[10px] text-muted-foreground">
							{productEval.uncertainty.quantitySource}
						</div>
					</div>
					<div class="rounded-lg border bg-muted/30 p-3">
						<div class="text-[11px] text-muted-foreground">Biên sai số giá vốn Δcᵢ</div>
						<div class="mt-0.5 font-mono text-base font-bold">
							±{productEval.uncertainty.unitCostPercent.toFixed(2)}%
						</div>
						<div class="mt-0.5 text-[10px] text-muted-foreground">
							{productEval.uncertainty.unitCostSource}
						</div>
					</div>
				</div>

				<div class="grid gap-3 sm:grid-cols-2">
					<div class="rounded-md border p-3">
						<div class="text-[11px] text-muted-foreground">Sai số đóng góp ròng (Worst-case)</div>
						<div class="mt-0.5 font-mono text-sm font-semibold">
							±{formatVND(productEval.uncertainty.contributionError.maxAbsoluteError)}
						</div>
					</div>
					<div class="rounded-md border p-3">
						<div class="text-[11px] text-muted-foreground">Sai số đóng góp ròng (RSS)</div>
						<div class="mt-0.5 font-mono text-sm font-semibold">
							±{formatVND(productEval.uncertainty.contributionError.rssAbsoluteError)}
						</div>
					</div>
				</div>
			</CardContent>
		</Card>
	</div>
{/if}
