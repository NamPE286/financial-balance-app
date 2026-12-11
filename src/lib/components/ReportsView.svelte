<script lang="ts">
	import { Badge } from '#lib/components/ui/badge/index.js';
	import { Button } from '#lib/components/ui/button/index.js';
	import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '#lib/components/ui/card/index.js';
	import {
		Table,
		TableBody,
		TableCell,
		TableFooter,
		TableHead,
		TableHeader,
		TableRow
	} from '#lib/components/ui/table/index.js';
	import { Tabs, TabsContent, TabsList, TabsTrigger } from '#lib/components/ui/tabs/index.js';
	import AlgorithmInspector from './AlgorithmInspector.svelte';
	import BreakEvenChart from './BreakEvenChart.svelte';
	import ProductAnalysisReport from './ProductAnalysisReport.svelte';
	import CostBreakdownChart from './CostBreakdownChart.svelte';
	import SummaryCards from './SummaryCards.svelte';
	import {
		COST_BASIS_LABELS,
		formatCompactVND,
		formatPercent,
		formatQuantity,
		formatVND,
		type FinancialAnalysisResult,
		type FinancialScenarioInput
	} from '#lib/finance';
	import { AlertTriangle, ArrowRight, BarChart3, Sparkles } from '@lucide/svelte';

	interface Props {
		scenario: FinancialScenarioInput;
		analysis: FinancialAnalysisResult;
		onOpenProductDetail: (productId: string) => void;
		onGoToOverview: () => void;
		onApplyOptimalPrice: (optimalPrice: number) => void;
	}

	let {
		scenario = $bindable(),
		analysis,
		onOpenProductDetail,
		onGoToOverview,
		onApplyOptimalPrice
	}: Props = $props();

	let clampedProgress = $derived(
		Math.max(0, Math.min(100, analysis.quantityBreakEven.attainmentPercent))
	);
</script>

{#if analysis.isEmptyDemo}
	<Card class="border shadow-none">
		<CardContent class="flex flex-col items-center gap-3 py-14 text-center">
			<BarChart3 class="size-9 text-muted-foreground" aria-hidden="true" />
			<div class="space-y-1">
				<h2 class="text-sm font-semibold">Chưa có dữ liệu để tính toán Báo cáo tài chính</h2>
				<p class="max-w-md text-xs text-muted-foreground">
					Hãy thêm sản phẩm, nhập kho & tạo phiếu chi Sổ quỹ, hoặc quay về trang Tổng quan để nạp nhanh một bộ dữ liệu mẫu (Prefill).
				</p>
			</div>
			<Button type="button" size="sm" onclick={onGoToOverview}>
				Đi tới Tổng quan / Prefill dữ liệu mẫu
				<ArrowRight class="size-3.5" aria-hidden="true" />
			</Button>
		</CardContent>
	</Card>
{:else}
	<!-- TRANG BÁO CÁO TÀI CHÍNH: TRUNG TÂM TÍNH TOÁN & PHÂN TÍCH SỐ LIỆU TOÀN CỬA HÀNG -->
	<div class="space-y-4">
		<!-- Chọn sản phẩm phân tích: dùng chung cho biểu đồ P(p) & D(p), giá tối ưu p* và Tab 5 -->
		<Card class="border shadow-none">
			<CardContent class="flex flex-wrap items-center gap-x-3 gap-y-1.5 px-5 py-3">
				<label for="report-product-switcher" class="text-xs font-medium text-muted-foreground">
					Sản phẩm phân tích:
				</label>
				<select
					id="report-product-switcher"
					bind:value={scenario.selectedProductId}
					class="h-8 rounded-md border border-input bg-card px-2.5 text-xs font-semibold text-foreground"
				>
					{#each scenario.products as p (p.id)}
						<option value={p.id}>{p.sku} — {p.name}</option>
					{/each}
				</select>
				<span class="text-[11px] text-muted-foreground">
					Áp dụng cho biểu đồ P(p) &amp; D(p), giá tối ưu p* và Tab 5 · Các số liệu khác tính cho toàn cửa hàng
				</span>
			</CardContent>
		</Card>

		<!-- 1. KPI Kết quả kinh doanh dự kiến -->
		<SummaryCards {scenario} {analysis} />

		<!-- Cảnh báo thiếu hàng toàn cửa hàng nếu có -->
		{#if analysis.inventorySummary.stockoutProductCount > 0}
			<Card class="border-amber-300 bg-amber-50/70 shadow-none dark:border-amber-500/30 dark:bg-amber-500/10">
				<CardContent class="flex flex-wrap items-center justify-between gap-3 px-5 py-3">
					<div class="flex items-center gap-2.5 text-xs">
						<AlertTriangle class="size-4 shrink-0 text-amber-600 dark:text-amber-400" aria-hidden="true" />
						<span>
							<strong>Cảnh báo kho:</strong> Có <strong>{analysis.inventorySummary.stockoutProductCount}</strong> sản phẩm dự kiến hụt tổng cộng
							<strong>{formatQuantity(Math.ceil(analysis.inventorySummary.totalShortageQuantity))} sp</strong> so với nhu cầu bán trong tháng.
						</span>
					</div>
				</CardContent>
			</Card>
		{/if}

		<!-- 2. Thanh tiến độ điểm hòa vốn X* -->
		<Card class="border shadow-none">
			<CardContent class="p-5">
				<div class="flex flex-wrap items-center justify-between gap-2">
					<div>
						<div class="flex items-center gap-2">
							<h2 class="text-sm font-semibold">Tiến độ đạt điểm cân bằng tài chính (Hòa vốn)</h2>
							<Badge
								variant={analysis.balanceStatus === 'profit'
									? 'secondary'
									: analysis.balanceStatus === 'loss'
										? 'destructive'
										: 'outline'}
							>
								{formatPercent(analysis.quantityBreakEven.attainmentPercent, 0)} mục tiêu hòa vốn
							</Badge>
						</div>
						<p class="mt-0.5 text-xs text-muted-foreground">{analysis.quantityBreakEven.note}</p>
					</div>

					{#if analysis.priceBreakEven.optimalPrice !== null}
						<Button
							type="button"
							size="sm"
							variant="secondary"
							onclick={() =>
								onApplyOptimalPrice(
									Math.round(analysis.priceBreakEven.optimalPrice! / 1000) * 1000
								)}
						>
							<Sparkles class="size-3.5" aria-hidden="true" />
							Áp dụng p* = {formatVND(analysis.priceBreakEven.optimalPrice)}
						</Button>
					{/if}
				</div>

				<div class="mt-3.5 space-y-1.5">
					<div class="h-2.5 w-full overflow-hidden rounded-full bg-muted">
						<div
							class={`h-full rounded-full transition-all duration-300 ${
								analysis.balanceStatus === 'profit' ? 'bg-emerald-500' : 'bg-primary'
							}`}
							style={`width: ${clampedProgress}%`}
						></div>
					</div>
					<div class="flex items-center justify-between text-[11px] text-muted-foreground">
						<span>0 sp</span>
						<span>
							Dự kiến: <strong class="text-foreground">{formatQuantity(Math.round(analysis.effectiveQuantity))} sp</strong>
							/ Hòa vốn X*:
							<strong class="text-foreground">
								{analysis.quantityBreakEven.breakEvenQuantity !== null
									? `${formatQuantity(Math.ceil(analysis.quantityBreakEven.breakEvenQuantity))} sp`
									: '—'}
							</strong>
						</span>
					</div>
				</div>
			</CardContent>
		</Card>

		<!-- 3. Các phân hệ Báo cáo chi tiết -->
		<Tabs value="balance" class="w-full">
			<TabsList class="flex h-auto w-full flex-wrap justify-start gap-1 rounded-lg border bg-card p-1">
				<TabsTrigger value="balance" class="text-xs">1. Cán cân & Hiệu quả SP</TabsTrigger>
				<TabsTrigger value="costs" class="text-xs">2. Tổng hợp Chi phí & Độ nhạy</TabsTrigger>
				<TabsTrigger value="inventory" class="text-xs">3. Dự báo Kho & Giá nhập</TabsTrigger>
				<TabsTrigger value="algorithms" class="text-xs">4. Chi tiết Phương pháp tính</TabsTrigger>
				<TabsTrigger value="product" class="text-xs">5. Phân tích sản phẩm (Spline)</TabsTrigger>
			</TabsList>

			<!-- TAB 1: BIỂU ĐỒ CÁN CÂN + HIỆU QUẢ TỪNG SẢN PHẨM -->
			<TabsContent value="balance" class="mt-4 space-y-4">
				<BreakEvenChart {scenario} {analysis} mode="both" {onApplyOptimalPrice} />

				<Card class="border shadow-none">
					<CardHeader class="border-b px-5 py-3.5">
						<CardTitle class="text-sm font-semibold">
							Hiệu quả kinh doanh & Điểm hòa vốn phân bổ theo từng sản phẩm (xᵢ*)
						</CardTitle>
						<CardDescription class="text-xs">
							Bấm vào từng sản phẩm để mở trang Thông tin sản phẩm & Phân tích chi tiết
						</CardDescription>
					</CardHeader>
					<CardContent class="p-0">
						<div class="overflow-x-auto">
							<Table class="min-w-[820px]">
								<TableHeader class="bg-muted/70">
									<TableRow>
										<TableHead class="px-4 text-xs">Sản phẩm</TableHead>
										<TableHead class="px-4 text-right text-xs">SL dự kiến</TableHead>
										<TableHead class="px-4 text-right text-xs">Doanh thu (Rᵢ)</TableHead>
										<TableHead class="px-4 text-right text-xs">Giá vốn (COGS)</TableHead>
										<TableHead class="px-4 text-right text-xs">Chi phí riêng</TableHead>
										<TableHead class="px-4 text-right text-xs">Đóng góp ròng</TableHead>
										<TableHead class="px-4 text-right text-xs">Hòa vốn xᵢ*</TableHead>
									</TableRow>
								</TableHeader>
								<TableBody>
									{#each analysis.productResults.filter((p) => p.active) as prod (prod.id)}
										<TableRow>
											<TableCell class="px-4">
												<button
													type="button"
													onclick={() => onOpenProductDetail(prod.id)}
													class="text-left text-xs font-semibold text-primary hover:underline"
												>
													{prod.name}
												</button>
												<div class="font-mono text-[10px] text-muted-foreground">
													{prod.sku} · {formatPercent(prod.revenueSharePercent)} DT
												</div>
											</TableCell>
											<TableCell class="px-4 text-right tabular-nums text-xs">
												{formatQuantity(Math.round(prod.effectiveQuantity))} sp
											</TableCell>
											<TableCell class="px-4 text-right tabular-nums text-xs font-semibold">
												{formatVND(prod.revenue)}
											</TableCell>
											<TableCell class="px-4 text-right tabular-nums text-xs">
												{formatVND(prod.cogs)}
											</TableCell>
											<TableCell class="px-4 text-right tabular-nums text-xs">
												{formatVND(prod.directExpenses)}
											</TableCell>
											<TableCell
												class={`px-4 text-right tabular-nums text-xs font-semibold ${
													prod.netContribution >= 0 ? 'text-profit' : 'text-loss'
												}`}
											>
												{formatVND(prod.netContribution)}
											</TableCell>
											<TableCell class="px-4 text-right tabular-nums text-xs font-medium">
												{prod.breakEvenQuantity !== null
													? `${formatQuantity(Math.ceil(prod.breakEvenQuantity))} sp`
													: '—'}
											</TableCell>
										</TableRow>
									{/each}
								</TableBody>
								<TableFooter>
									<TableRow>
										<TableCell class="px-4 text-xs font-semibold">Tổng danh mục đang bán</TableCell>
										<TableCell class="px-4 text-right tabular-nums text-xs font-bold">
											{formatQuantity(Math.round(analysis.effectiveQuantity))} sp
										</TableCell>
										<TableCell class="px-4 text-right tabular-nums text-xs font-bold">
											{formatVND(analysis.revenue)}
										</TableCell>
										<TableCell class="px-4 text-right tabular-nums text-xs font-bold">
											{formatVND(analysis.costs.productsCogs)}
										</TableCell>
										<TableCell class="px-4 text-right tabular-nums text-xs font-bold">
											{formatVND(
												analysis.productResults.reduce((s, p) => s + (p.active ? p.directExpenses : 0), 0)
											)}
										</TableCell>
										<TableCell class="px-4 text-right tabular-nums text-xs font-bold text-profit">
											{formatVND(
												analysis.productResults.reduce((s, p) => s + (p.active ? p.netContribution : 0), 0)
											)}
										</TableCell>
										<TableCell class="px-4 text-right tabular-nums text-xs font-bold">
											{analysis.quantityBreakEven.breakEvenQuantity !== null
												? `${formatQuantity(Math.ceil(analysis.quantityBreakEven.breakEvenQuantity))} sp`
												: '—'}
										</TableCell>
									</TableRow>
								</TableFooter>
							</Table>
						</div>
					</CardContent>
				</Card>
			</TabsContent>

			<!-- TAB 2: TỔNG HỢP CHI PHÍ SỔ QUỸ & ĐỘ NHẠY -->
			<TabsContent value="costs" class="mt-4 space-y-4">
				<CostBreakdownChart {analysis} />

				<Card class="border shadow-none">
					<CardHeader class="border-b px-5 py-3.5">
						<CardTitle class="text-sm font-semibold">
							Bảng kết xuất chi phí chi tiết (Giá vốn + Các phiếu chi Sổ quỹ)
						</CardTitle>
						<CardDescription class="text-xs">
							Tỷ lệ tổng chi phí / doanh thu: {formatPercent(analysis.costToRevenuePercent)}
						</CardDescription>
					</CardHeader>
					<CardContent class="p-0">
						<div class="overflow-x-auto">
							<Table class="min-w-[720px]">
								<TableHeader class="bg-muted/70">
									<TableRow>
										<TableHead class="w-24 px-4 text-xs">Mã</TableHead>
										<TableHead class="px-4 text-xs">Hạng mục chi phí</TableHead>
										<TableHead class="w-24 px-4 text-xs">Nhóm</TableHead>
										<TableHead class="w-44 px-4 text-xs">Cách tính</TableHead>
										<TableHead class="px-4 text-right text-xs">Thành tiền / tháng</TableHead>
										<TableHead class="w-24 px-4 text-right text-xs">Tỷ trọng</TableHead>
									</TableRow>
								</TableHeader>
								<TableBody>
									<TableRow class="bg-sky-50/60 dark:bg-sky-500/10">
										<TableCell class="px-4 font-mono text-xs font-semibold text-primary">AUTO-COGS</TableCell>
										<TableCell class="px-4 text-xs font-semibold">
											Tổng giá vốn hàng bán + Phí VC các lượt nhập lô
										</TableCell>
										<TableCell class="px-4 text-xs">Nhóm A</TableCell>
										<TableCell class="px-4 text-xs text-muted-foreground">Tự động từ SP & Phiếu nhập</TableCell>
										<TableCell class="px-4 text-right tabular-nums text-xs font-bold">
											{formatVND(analysis.costs.productsCogs + analysis.costs.batchShippingFees)}
										</TableCell>
										<TableCell class="px-4 text-right tabular-nums text-xs">
											{formatPercent(
												analysis.costs.total > 0
													? ((analysis.costs.productsCogs + analysis.costs.batchShippingFees) /
															analysis.costs.total) *
															100
													: 0
											)}
										</TableCell>
									</TableRow>

									{#each analysis.costs.evaluatedItems.filter((i) => i.active) as item (item.id)}
										<TableRow>
											<TableCell class="px-4 font-mono text-xs font-semibold text-primary">
												{item.code}
											</TableCell>
											<TableCell class="px-4 text-xs font-medium">{item.name}</TableCell>
											<TableCell class="px-4 text-xs">Nhóm {item.group}</TableCell>
											<TableCell class="px-4 text-xs text-muted-foreground">
												{COST_BASIS_LABELS[item.basis]}
											</TableCell>
											<TableCell class="px-4 text-right tabular-nums text-xs font-semibold">
												{formatVND(item.computedCost)}
											</TableCell>
											<TableCell class="px-4 text-right tabular-nums text-xs text-muted-foreground">
												{formatPercent(item.sharePercent)}
											</TableCell>
										</TableRow>
									{/each}
								</TableBody>
								<TableFooter>
									<TableRow>
										<TableCell colspan={4} class="px-4 text-xs font-semibold">
											Tổng chi phí vận hành toàn cửa hàng (C)
										</TableCell>
										<TableCell class="px-4 text-right tabular-nums text-sm font-bold">
											{formatVND(analysis.costs.total)}
										</TableCell>
										<TableCell class="px-4 text-right tabular-nums text-xs font-bold">100%</TableCell>
									</TableRow>
								</TableFooter>
							</Table>
						</div>
					</CardContent>
				</Card>
			</TabsContent>

			<!-- TAB 3: DỰ BÁO KHO & GIÁ NHẬP -->
			<TabsContent value="inventory" class="mt-4 space-y-4">
				<Card class="border shadow-none">
					<CardContent class="p-0">
						<div class="grid divide-y sm:grid-cols-2 sm:divide-y-0 xl:grid-cols-4 xl:divide-x">
							<div class="p-4">
								<div class="text-xs text-muted-foreground">Tổng nguồn hàng sẵn có</div>
								<div class="mt-1 tabular-nums text-lg font-bold">
									{formatQuantity(analysis.inventorySummary.totalAvailableStock)} sp
								</div>
								<div class="text-[11px] text-muted-foreground">
									Tồn đầu {formatQuantity(analysis.inventorySummary.totalOpeningStock)} + Nhập {formatQuantity(
										analysis.inventorySummary.totalImportedQuantity
									)} ({analysis.inventorySummary.totalImportBatches} lượt)
								</div>
							</div>
							<div class="p-4">
								<div class="text-xs text-muted-foreground">Dự báo tồn kho cuối kỳ</div>
								<div class="mt-1 tabular-nums text-lg font-bold text-profit">
									{formatQuantity(Math.round(analysis.inventorySummary.totalProjectedEndingStock))} sp
								</div>
								<div class="text-[11px] text-muted-foreground">
									Giá trị vốn tồn cuối: {formatCompactVND(analysis.inventorySummary.endingInventoryValue)}
								</div>
							</div>
							<div class="p-4">
								<div class="text-xs text-muted-foreground">Tổng vốn chi nhập lô trong kỳ</div>
								<div class="mt-1 tabular-nums text-lg font-bold">
									{formatVND(analysis.inventorySummary.totalImportSpend)}
								</div>
							</div>
							<div class="p-4">
								<div class="text-xs text-muted-foreground">Sản phẩm hụt hàng (Stockout)</div>
								<div
									class={`mt-1 tabular-nums text-lg font-bold ${
										analysis.inventorySummary.stockoutProductCount > 0 ? 'text-loss' : ''
									}`}
								>
									{analysis.inventorySummary.stockoutProductCount} mã SP
								</div>
								<div class="text-[11px] text-muted-foreground">
									{analysis.inventorySummary.totalShortageQuantity > 0
										? `Thiếu tổng ${formatQuantity(Math.ceil(analysis.inventorySummary.totalShortageQuantity))} sp`
										: 'Đủ hàng đáp ứng kế hoạch bán'}
								</div>
							</div>
						</div>
					</CardContent>
				</Card>

				<Card class="border shadow-none">
					<CardHeader class="border-b px-5 py-3.5">
						<CardTitle class="text-sm font-semibold">
							Dự báo tồn kho, ngày đủ hàng & xu hướng giá nhập theo từng sản phẩm
						</CardTitle>
					</CardHeader>
					<CardContent class="p-0">
						<div class="overflow-x-auto">
							<Table class="min-w-[820px]">
								<TableHeader class="bg-muted/70">
									<TableRow>
										<TableHead class="px-4 text-xs">Sản phẩm</TableHead>
										<TableHead class="px-4 text-right text-xs">Tồn đầu</TableHead>
										<TableHead class="px-4 text-right text-xs">Đã nhập (Lượt)</TableHead>
										<TableHead class="px-4 text-right text-xs">Bán dự kiến</TableHead>
										<TableHead class="px-4 text-right text-xs">Dự báo cuối kỳ</TableHead>
										<TableHead class="px-4 text-right text-xs">Đủ hàng</TableHead>
										<TableHead class="px-4 text-right text-xs">Giá vốn BQ · Dự báo lô tới</TableHead>
										<TableHead class="px-4 text-right text-xs">Trạng thái</TableHead>
									</TableRow>
								</TableHeader>
								<TableBody>
									{#each analysis.productResults.filter((p) => p.active) as prod (prod.id)}
										<TableRow>
											<TableCell class="px-4">
												<button
													type="button"
													onclick={() => onOpenProductDetail(prod.id)}
													class="text-left text-xs font-semibold text-primary hover:underline"
												>
													{prod.name}
												</button>
												<div class="font-mono text-[10px] text-muted-foreground">{prod.sku}</div>
											</TableCell>
											<TableCell class="px-4 text-right tabular-nums text-xs">
												{formatQuantity(prod.inventory.openingStock)}
											</TableCell>
											<TableCell class="px-4 text-right tabular-nums text-xs">
												+{formatQuantity(prod.inventory.totalImportedQuantity)} ({prod.inventory.importBatchCount})
											</TableCell>
											<TableCell class="px-4 text-right tabular-nums text-xs">
												{formatQuantity(Math.round(prod.effectiveQuantity))}
											</TableCell>
											<TableCell
												class={`px-4 text-right tabular-nums text-xs font-semibold ${
													prod.inventory.shortageQuantity > 0 ? 'text-loss' : 'text-profit'
												}`}
											>
												{#if prod.inventory.shortageQuantity > 0}
													-{formatQuantity(Math.ceil(prod.inventory.shortageQuantity))}
												{:else}
													{formatQuantity(Math.round(prod.inventory.projectedEndingStock))}
												{/if}
											</TableCell>
											<TableCell class="px-4 text-right tabular-nums text-xs text-muted-foreground">
												{prod.inventory.daysOfCover !== null
													? `~${Math.round(prod.inventory.daysOfCover)} ngày`
													: '—'}
											</TableCell>
											<TableCell class="px-4 text-right tabular-nums text-xs">
												<div class="font-medium">{formatVND(prod.inventory.weightedAverageUnitCost)}</div>
												{#if prod.inventory.predictedNextImportCost !== null}
													<div class="text-[10px] text-muted-foreground">
														Lô tới: {formatVND(prod.inventory.predictedNextImportCost)}
													</div>
												{/if}
											</TableCell>
											<TableCell class="px-4 text-right">
												{#if prod.inventory.stockStatus === 'stockout'}
													<Badge variant="destructive" class="text-[10px]">Thiếu hàng</Badge>
												{:else if prod.inventory.stockStatus === 'low'}
													<Badge variant="outline" class="border-amber-400 text-[10px] text-amber-600">
														Sắp hết
													</Badge>
												{:else if prod.inventory.stockStatus === 'overstock'}
													<Badge variant="outline" class="text-[10px]">Tồn cao</Badge>
												{:else}
													<Badge variant="secondary" class="text-[10px]">An toàn</Badge>
												{/if}
											</TableCell>
										</TableRow>
									{/each}
								</TableBody>
							</Table>
						</div>
					</CardContent>
				</Card>
			</TabsContent>

			<!-- TAB 4: CHI TIẾT PHƯƠNG PHÁP TÍNH -->
			<TabsContent value="algorithms" class="mt-4">
				<AlgorithmInspector {analysis} />
			</TabsContent>

			<!-- TAB 5: PHÂN TÍCH TỪNG SẢN PHẨM (Spline D(p), c(Q), P(p), sai số) -->
			<TabsContent value="product" class="mt-4">
				<ProductAnalysisReport bind:scenario {analysis} {onApplyOptimalPrice} />
			</TabsContent>
		</Tabs>
	</div>
{/if}
