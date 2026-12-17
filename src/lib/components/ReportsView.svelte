<script lang="ts">
	import { Badge } from '#lib/components/ui/badge/index.js';
	import { Button } from '#lib/components/ui/button/index.js';
	import { Card, CardContent } from '#lib/components/ui/card/index.js';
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
	import ProductAnalysisReport from './ProductAnalysisReport.svelte';
	import SummaryCards from './SummaryCards.svelte';
	import ChartCanvas from './charts/ChartCanvas.svelte';
	import ReportChartCard from './charts/ReportChartCard.svelte';
	import {
		breakEvenChart,
		contributionChart,
		costStructureChart,
		inventoryChart,
		sensitivityChart
	} from './charts/report-charts.js';
	import {
		COST_BASIS_LABELS,
		formatCompactVND,
		formatPercent,
		formatQuantity,
		formatVND,
		type FinancialAnalysisResult,
		type FinancialScenarioInput
	} from '#lib/finance';
	import { AlertTriangle, ArrowRight, BarChart3 } from '@lucide/svelte';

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

	let activeTab = $state('overview');
	let activeProducts = $derived(analysis.productResults.filter((p) => p.active));
	let cogsAndShipping = $derived(analysis.costs.productsCogs + analysis.costs.batchShippingFees);
</script>

{#if analysis.isEmptyDemo}
	<Card class="border shadow-none">
		<CardContent class="flex flex-col items-center gap-3 py-14 text-center">
			<BarChart3 class="size-9 text-muted-foreground" aria-hidden="true" />
			<div class="space-y-1">
				<h2 class="text-sm font-semibold">Chưa có dữ liệu để lập báo cáo</h2>
				<p class="max-w-md text-xs text-muted-foreground">
					Thêm sản phẩm và phiếu chi hoặc dùng dữ liệu mẫu.
				</p>
			</div>
			<Button type="button" size="sm" onclick={onGoToOverview}>
				Đi tới Tổng quan
				<ArrowRight class="size-3.5" aria-hidden="true" />
			</Button>
		</CardContent>
	</Card>
{:else}
	<div class="space-y-4">
		<!-- KPI kết quả kinh doanh -->
		<SummaryCards {scenario} {analysis} />

		{#if analysis.inventorySummary.stockoutProductCount > 0}
			<div
				role="alert"
				class="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-amber-300 bg-amber-50 px-4 py-2.5 text-xs dark:border-amber-500/30 dark:bg-amber-500/10"
			>
				<span class="flex items-center gap-2">
					<AlertTriangle class="size-4 shrink-0 text-amber-600 dark:text-amber-400" aria-hidden="true" />
					<span>
						<strong>{analysis.inventorySummary.stockoutProductCount} sản phẩm</strong> sẽ thiếu tổng cộng
						<strong>{formatQuantity(Math.ceil(analysis.inventorySummary.totalShortageQuantity))} sp</strong>
						so với nhu cầu bán trong tháng.
					</span>
				</span>
				<button
					type="button"
					class="font-medium text-amber-700 hover:underline dark:text-amber-300"
					onclick={() => (activeTab = 'inventory')}
				>
					Xem tồn kho →
				</button>
			</div>
		{/if}

		<Tabs bind:value={activeTab} class="w-full">
			<TabsList class="h-auto w-full flex-wrap justify-start gap-1 rounded-lg border bg-card p-1">
				<TabsTrigger value="overview" class="text-xs">Tổng quan</TabsTrigger>
				<TabsTrigger value="pricing" class="text-xs">Giá bán & Sản phẩm</TabsTrigger>
				<TabsTrigger value="costs" class="text-xs">Chi phí & Độ nhạy</TabsTrigger>
				<TabsTrigger value="inventory" class="text-xs">Tồn kho</TabsTrigger>
				<TabsTrigger value="methods" class="text-xs">Phương pháp tính</TabsTrigger>
			</TabsList>

			<!-- ============ TAB: TỔNG QUAN ============ -->
			<TabsContent value="overview" class="mt-4 space-y-4">
				<ReportChartCard
					title="Điểm hòa vốn"
				>
					<ChartCanvas
						class="h-80"
						label="Biểu đồ doanh thu, tổng chi phí và lợi nhuận theo sản lượng bán"
						build={(t) => breakEvenChart(analysis, t)}
					/>
					{#snippet footer()}
						{#if analysis.quantityBreakEven.breakEvenQuantity !== null}
							<div class="flex flex-wrap gap-x-6 gap-y-1">
								<span>Hòa vốn <strong class="text-foreground">{formatQuantity(Math.ceil(analysis.quantityBreakEven.breakEvenQuantity))} sp/tháng</strong></span>
								<span>Doanh thu hòa vốn <strong class="text-foreground">{formatCompactVND(analysis.quantityBreakEven.breakEvenRevenue ?? 0)}</strong></span>
								<span>Đạt <strong class={analysis.balanceStatus === 'loss' ? 'text-loss' : 'text-profit'}>{formatPercent(analysis.quantityBreakEven.attainmentPercent, 0)}</strong></span>
							</div>
						{:else}
							{analysis.quantityBreakEven.note}
						{/if}
					{/snippet}
				</ReportChartCard>

				<div class="grid gap-4 lg:grid-cols-5">
					<ReportChartCard
						class="lg:col-span-3"
						title="Lãi đóng góp theo sản phẩm"
					>
						<ChartCanvas
							class="h-64"
							label="Biểu đồ lãi đóng góp theo sản phẩm"
							build={(t) => contributionChart(analysis.productResults, t)}
						/>
					</ReportChartCard>

					<ReportChartCard
						class="lg:col-span-2"
						title="Cơ cấu chi phí"
						description={`Tổng chi phí ${formatCompactVND(analysis.costs.total)} / tháng`}
					>
						<ChartCanvas
							class="h-64"
							label="Biểu đồ cơ cấu chi phí theo 4 nhóm"
							build={(t) => costStructureChart(analysis, t)}
						/>
					</ReportChartCard>
				</div>

				<ReportChartCard
					title="Kết quả theo từng sản phẩm"
				>
					<div class="-mx-5 overflow-x-auto">
						<Table class="min-w-[820px]">
							<TableHeader class="bg-muted/60">
								<TableRow>
									<TableHead class="px-5 text-xs">Sản phẩm</TableHead>
									<TableHead class="px-4 text-right text-xs">Bán dự kiến</TableHead>
									<TableHead class="px-4 text-right text-xs">Doanh thu</TableHead>
									<TableHead class="px-4 text-right text-xs">Giá vốn</TableHead>
									<TableHead class="px-4 text-right text-xs">Chi phí riêng</TableHead>
									<TableHead class="px-4 text-right text-xs">Lãi đóng góp</TableHead>
									<TableHead class="px-5 text-right text-xs">Hòa vốn khi bán</TableHead>
								</TableRow>
							</TableHeader>
							<TableBody>
								{#each activeProducts as prod (prod.id)}
									<TableRow>
										<TableCell class="px-5">
											<button
												type="button"
												onclick={() => onOpenProductDetail(prod.id)}
												class="text-left text-xs font-semibold text-primary hover:underline"
											>
												{prod.name}
											</button>
											<div class="text-[10.5px] text-muted-foreground">
												{prod.sku} · {formatPercent(prod.revenueSharePercent)} doanh thu
											</div>
										</TableCell>
										<TableCell class="px-4 text-right tabular-nums text-xs">
											{formatQuantity(Math.round(prod.effectiveQuantity))} sp
										</TableCell>
										<TableCell class="px-4 text-right tabular-nums text-xs font-medium">
											{formatVND(prod.revenue)}
										</TableCell>
										<TableCell class="px-4 text-right tabular-nums text-xs">{formatVND(prod.cogs)}</TableCell>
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
										<TableCell class="px-5 text-right tabular-nums text-xs">
											{prod.breakEvenQuantity !== null
												? `${formatQuantity(Math.ceil(prod.breakEvenQuantity))} sp`
												: '—'}
										</TableCell>
									</TableRow>
								{/each}
							</TableBody>
							<TableFooter>
								<TableRow>
									<TableCell class="px-5 text-xs font-semibold">Toàn cửa hàng</TableCell>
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
										{formatVND(activeProducts.reduce((s, p) => s + p.directExpenses, 0))}
									</TableCell>
									<TableCell class="px-4 text-right tabular-nums text-xs font-bold">
										{formatVND(activeProducts.reduce((s, p) => s + p.netContribution, 0))}
									</TableCell>
									<TableCell class="px-5 text-right tabular-nums text-xs font-bold">
										{analysis.quantityBreakEven.breakEvenQuantity !== null
											? `${formatQuantity(Math.ceil(analysis.quantityBreakEven.breakEvenQuantity))} sp`
											: '—'}
									</TableCell>
								</TableRow>
							</TableFooter>
						</Table>
					</div>
				</ReportChartCard>
			</TabsContent>

			<!-- ============ TAB: GIÁ BÁN & SẢN PHẨM ============ -->
			<TabsContent value="pricing" class="mt-4">
				<ProductAnalysisReport bind:scenario {analysis} {onApplyOptimalPrice} />
			</TabsContent>

			<!-- ============ TAB: CHI PHÍ & ĐỘ NHẠY ============ -->
			<TabsContent value="costs" class="mt-4 space-y-4">
				<div class="grid gap-4 lg:grid-cols-5">
					<ReportChartCard
						class="lg:col-span-2"
						title="Cơ cấu chi phí theo nhóm"
						description={`Tổng ${formatVND(analysis.costs.total)} / tháng · ${formatPercent(analysis.costToRevenuePercent)} doanh thu`}
					>
						<ChartCanvas
							class="h-72"
							label="Biểu đồ cơ cấu chi phí theo 4 nhóm"
							build={(t) => costStructureChart(analysis, t)}
						/>
					</ReportChartCard>

					<ReportChartCard
						class="lg:col-span-3"
						title="Độ nhạy lợi nhuận (±10%)"
					>
						<ChartCanvas
							class="h-72"
							label="Biểu đồ độ nhạy lợi nhuận theo từng yếu tố"
							build={(t) => sensitivityChart(analysis.sensitivity, analysis.profit, t)}
						/>
					</ReportChartCard>
				</div>

				<ReportChartCard title="Chi tiết các khoản chi trong tháng">
					<div class="-mx-5 overflow-x-auto">
						<Table class="min-w-[720px]">
							<TableHeader class="bg-muted/60">
								<TableRow>
									<TableHead class="w-24 px-5 text-xs">Mã</TableHead>
									<TableHead class="px-4 text-xs">Khoản chi</TableHead>
									<TableHead class="w-20 px-4 text-xs">Nhóm</TableHead>
									<TableHead class="w-44 px-4 text-xs">Cách tính</TableHead>
									<TableHead class="px-4 text-right text-xs">Số tiền / tháng</TableHead>
									<TableHead class="w-40 px-5 text-xs">Tỷ trọng</TableHead>
								</TableRow>
							</TableHeader>
							<TableBody>
								{#each [{ id: 'auto', code: 'GIÁ VỐN', name: 'Giá vốn hàng bán + phí vận chuyển lô nhập', group: 'A', basisLabel: 'Tự động từ sản phẩm & phiếu nhập', cost: cogsAndShipping, share: analysis.costs.total > 0 ? (cogsAndShipping / analysis.costs.total) * 100 : 0 }, ...analysis.costs.evaluatedItems
										.filter((i) => i.active)
										.map((i) => ({ id: i.id, code: i.code, name: i.name, group: i.group, basisLabel: COST_BASIS_LABELS[i.basis], cost: i.computedCost, share: i.sharePercent }))] as item (item.id)}
									<TableRow>
										<TableCell class="px-5 font-mono text-[11px] font-semibold text-primary">{item.code}</TableCell>
										<TableCell class="px-4 text-xs font-medium">{item.name}</TableCell>
										<TableCell class="px-4 text-xs">{item.group}</TableCell>
										<TableCell class="px-4 text-xs text-muted-foreground">{item.basisLabel}</TableCell>
										<TableCell class="px-4 text-right tabular-nums text-xs font-semibold">
											{formatVND(item.cost)}
										</TableCell>
										<TableCell class="px-5">
											<div class="flex items-center gap-2">
												<div class="h-1.5 flex-1 overflow-hidden rounded-full bg-muted">
													<div
														class="h-full rounded-full bg-primary"
														style={`width: ${Math.max(1, Math.min(100, item.share))}%`}
													></div>
												</div>
												<span class="w-11 text-right tabular-nums text-[11px] text-muted-foreground">
													{formatPercent(item.share)}
												</span>
											</div>
										</TableCell>
									</TableRow>
								{/each}
							</TableBody>
							<TableFooter>
								<TableRow>
									<TableCell colspan={4} class="px-5 text-xs font-semibold">Tổng chi phí toàn cửa hàng</TableCell>
									<TableCell class="px-4 text-right tabular-nums text-sm font-bold">
										{formatVND(analysis.costs.total)}
									</TableCell>
									<TableCell class="px-5 text-xs font-bold">100%</TableCell>
								</TableRow>
							</TableFooter>
						</Table>
					</div>
				</ReportChartCard>
			</TabsContent>

			<!-- ============ TAB: TỒN KHO ============ -->
			<TabsContent value="inventory" class="mt-4 space-y-4">
				<div class="grid gap-px overflow-hidden rounded-xl border bg-border sm:grid-cols-2 xl:grid-cols-4">
					{#each [
						{ label: 'Hàng sẵn có trong tháng', value: `${formatQuantity(analysis.inventorySummary.totalAvailableStock)} sp`, sub: `Tồn đầu ${formatQuantity(analysis.inventorySummary.totalOpeningStock)} + nhập ${formatQuantity(analysis.inventorySummary.totalImportedQuantity)}`, tone: '' },
						{ label: 'Tồn kho cuối kỳ (dự báo)', value: `${formatQuantity(Math.round(analysis.inventorySummary.totalProjectedEndingStock))} sp`, sub: `Giá trị ${formatCompactVND(analysis.inventorySummary.endingInventoryValue)}`, tone: '' },
						{ label: 'Tiền nhập hàng trong kỳ', value: formatCompactVND(analysis.inventorySummary.totalImportSpend), sub: `${analysis.inventorySummary.totalImportBatches} phiếu nhập`, tone: '' },
						{ label: 'Sản phẩm sẽ thiếu hàng', value: `${analysis.inventorySummary.stockoutProductCount} sản phẩm`, sub: analysis.inventorySummary.totalShortageQuantity > 0 ? `Thiếu ${formatQuantity(Math.ceil(analysis.inventorySummary.totalShortageQuantity))} sp` : 'Đủ hàng cho kế hoạch bán', tone: analysis.inventorySummary.stockoutProductCount > 0 ? 'text-loss' : 'text-profit' }
					] as kpi (kpi.label)}
						<div class="bg-card p-4">
							<div class="text-xs text-muted-foreground">{kpi.label}</div>
							<div class={`mt-1 tabular-nums text-lg font-bold ${kpi.tone}`}>{kpi.value}</div>
							<div class="text-[11px] text-muted-foreground">{kpi.sub}</div>
						</div>
					{/each}
				</div>

				<ReportChartCard
					title="Hàng sẵn có và nhu cầu bán"
				>
					<ChartCanvas
						class="h-72"
						label="Biểu đồ hàng sẵn có so với nhu cầu bán theo sản phẩm"
						build={(t) => inventoryChart(analysis.productResults, t)}
					/>
				</ReportChartCard>

				<ReportChartCard title="Dự báo tồn kho theo sản phẩm">
					<div class="-mx-5 overflow-x-auto">
						<Table class="min-w-[820px]">
							<TableHeader class="bg-muted/60">
								<TableRow>
									<TableHead class="px-5 text-xs">Sản phẩm</TableHead>
									<TableHead class="px-4 text-right text-xs">Tồn đầu</TableHead>
									<TableHead class="px-4 text-right text-xs">Đã nhập</TableHead>
									<TableHead class="px-4 text-right text-xs">Bán dự kiến</TableHead>
									<TableHead class="px-4 text-right text-xs">Cuối kỳ</TableHead>
									<TableHead class="px-4 text-right text-xs">Đủ bán</TableHead>
									<TableHead class="px-4 text-right text-xs">Giá vốn BQ · lô tới</TableHead>
									<TableHead class="px-5 text-right text-xs">Trạng thái</TableHead>
								</TableRow>
							</TableHeader>
							<TableBody>
								{#each activeProducts as prod (prod.id)}
									<TableRow>
										<TableCell class="px-5">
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
											+{formatQuantity(prod.inventory.totalImportedQuantity)}
										</TableCell>
										<TableCell class="px-4 text-right tabular-nums text-xs">
											{formatQuantity(Math.round(prod.effectiveQuantity))}
										</TableCell>
										<TableCell
											class={`px-4 text-right tabular-nums text-xs font-semibold ${
												prod.inventory.shortageQuantity > 0 ? 'text-loss' : ''
											}`}
										>
											{prod.inventory.shortageQuantity > 0
												? `−${formatQuantity(Math.ceil(prod.inventory.shortageQuantity))}`
												: formatQuantity(Math.round(prod.inventory.projectedEndingStock))}
										</TableCell>
										<TableCell class="px-4 text-right tabular-nums text-xs text-muted-foreground">
											{prod.inventory.daysOfCover !== null ? `~${Math.round(prod.inventory.daysOfCover)} ngày` : '—'}
										</TableCell>
										<TableCell class="px-4 text-right tabular-nums text-xs">
											<div class="font-medium">{formatVND(prod.inventory.weightedAverageUnitCost)}</div>
											{#if prod.inventory.predictedNextImportCost !== null}
												<div class="text-[10px] text-muted-foreground">
													Lô tới ~{formatVND(prod.inventory.predictedNextImportCost)}
												</div>
											{/if}
										</TableCell>
										<TableCell class="px-5 text-right">
											{#if prod.inventory.stockStatus === 'stockout'}
												<Badge variant="destructive" class="text-[10px]">Thiếu hàng</Badge>
											{:else if prod.inventory.stockStatus === 'low'}
												<Badge variant="outline" class="border-amber-400 text-[10px] text-amber-600">Sắp hết</Badge>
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
				</ReportChartCard>
			</TabsContent>

			<!-- ============ TAB: PHƯƠNG PHÁP TÍNH ============ -->
			<TabsContent value="methods" class="mt-4">
				<AlgorithmInspector {analysis} />
			</TabsContent>
		</Tabs>
	</div>
{/if}
