<script lang="ts">
	import { Badge } from '#lib/components/ui/badge/index.js';
	import { Button } from '#lib/components/ui/button/index.js';
	import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '#lib/components/ui/card/index.js';
	import { Input } from '#lib/components/ui/input/index.js';
	import { Label } from '#lib/components/ui/label/index.js';
	import { Slider } from '#lib/components/ui/slider/index.js';
	import { Switch } from '#lib/components/ui/switch/index.js';
	import {
		Table,
		TableBody,
		TableCell,
		TableHead,
		TableHeader,
		TableRow
	} from '#lib/components/ui/table/index.js';
	import {
		formatCompactVND,
		formatQuantity,
		formatVND,
		type FinancialAnalysisResult,
		type FinancialScenarioInput
	} from '#lib/finance';
	import {
		AlertTriangle,
		ArrowRight,
		Boxes,
		Layers,
		PackageCheck,
		Truck
	} from '@lucide/svelte';

	interface Props {
		scenario: FinancialScenarioInput;
		analysis: FinancialAnalysisResult;
		onOpenProductBatches: (productId: string) => void;
	}

	let { scenario = $bindable(), analysis, onOpenProductBatches }: Props = $props();
</script>

<div class="space-y-4">
	<!-- 1. KPI Dự báo Kho & Nhập hàng toàn cửa hàng -->
	<Card class="border shadow-none">
		<CardContent class="p-0">
			<div class="grid divide-y sm:grid-cols-2 sm:divide-y-0 xl:grid-cols-4 xl:divide-x">
				<div class="flex items-start gap-3 p-4">
					<span class="flex size-9 shrink-0 items-center justify-center rounded-full bg-sky-100 text-sky-600 dark:bg-sky-500/15 dark:text-sky-400">
						<Boxes class="size-4.5" aria-hidden="true" />
					</span>
					<div>
						<div class="text-xs text-muted-foreground">Tổng tồn đầu kỳ</div>
						<div class="mt-0.5 tabular-nums text-lg font-bold">
							{formatQuantity(analysis.inventorySummary.totalOpeningStock)}
							<span class="text-xs font-normal text-muted-foreground">sp</span>
						</div>
					</div>
				</div>

				<div class="flex items-start gap-3 p-4">
					<span class="flex size-9 shrink-0 items-center justify-center rounded-full bg-amber-100 text-amber-600 dark:bg-amber-500/15 dark:text-amber-400">
						<Truck class="size-4.5" aria-hidden="true" />
					</span>
					<div>
						<div class="text-xs text-muted-foreground">Tổng SL nhập trong kỳ</div>
						<div class="mt-0.5 tabular-nums text-lg font-bold">
							+{formatQuantity(analysis.inventorySummary.totalImportedQuantity)}
							<span class="text-xs font-normal text-muted-foreground">
								sp ({analysis.inventorySummary.totalImportBatches} lượt)
							</span>
						</div>
						<div class="text-[11px] text-muted-foreground">
							Vốn nhập: {formatCompactVND(analysis.inventorySummary.totalImportSpend)}
						</div>
					</div>
				</div>

				<div class="flex items-start gap-3 p-4">
					<span class="flex size-9 shrink-0 items-center justify-center rounded-full bg-emerald-100 text-emerald-600 dark:bg-emerald-500/15 dark:text-emerald-400">
						<PackageCheck class="size-4.5" aria-hidden="true" />
					</span>
					<div>
						<div class="text-xs text-muted-foreground">Dự báo tồn kho cuối kỳ</div>
						<div class="mt-0.5 tabular-nums text-lg font-bold">
							{formatQuantity(Math.round(analysis.inventorySummary.totalProjectedEndingStock))}
							<span class="text-xs font-normal text-muted-foreground">sp</span>
						</div>
						<div class="text-[11px] text-muted-foreground">
							Giá trị tồn: {formatCompactVND(analysis.inventorySummary.endingInventoryValue)}
						</div>
					</div>
				</div>

				<div class="flex items-start gap-3 p-4">
					<span
						class={`flex size-9 shrink-0 items-center justify-center rounded-full ${
							analysis.inventorySummary.stockoutProductCount > 0
								? 'bg-rose-100 text-rose-600 dark:bg-rose-500/15 dark:text-rose-400'
								: 'bg-violet-100 text-violet-600 dark:bg-violet-500/15 dark:text-violet-400'
						}`}
					>
						{#if analysis.inventorySummary.stockoutProductCount > 0}
							<AlertTriangle class="size-4.5" aria-hidden="true" />
						{:else}
							<Layers class="size-4.5" aria-hidden="true" />
						{/if}
					</span>
					<div>
						<div class="text-xs text-muted-foreground">Cảnh báo thiếu hàng</div>
						<div
							class={`mt-0.5 tabular-nums text-lg font-bold ${
								analysis.inventorySummary.stockoutProductCount > 0 ? 'text-loss' : ''
							}`}
						>
							{analysis.inventorySummary.stockoutProductCount}
							<span class="text-xs font-normal text-muted-foreground">mã SP hụt kho</span>
						</div>
						{#if analysis.inventorySummary.totalShortageQuantity > 0}
							<div class="text-[11px] text-loss">
								Cần nhập thêm ≥ {formatQuantity(Math.ceil(analysis.inventorySummary.totalShortageQuantity))} sp
							</div>
						{:else}
							<div class="text-[11px] text-muted-foreground">Nguồn cung đáp ứng đủ</div>
						{/if}
					</div>
				</div>
			</div>
		</CardContent>
	</Card>

	<!-- 2. Bảng dự báo tồn kho & lượt nhập theo từng sản phẩm -->
	<Card class="border shadow-none">
		<CardHeader class="border-b px-5 py-3.5">
			<CardTitle class="text-sm font-semibold">Dự báo tồn kho, vòng quay & giá nhập theo từng sản phẩm</CardTitle>
			<CardDescription class="text-xs">
				Tính trực tiếp từ tồn đầu kỳ, danh sách phiếu nhập lô và sản lượng tiêu thụ dự kiến của mỗi sản phẩm
			</CardDescription>
		</CardHeader>
		<CardContent class="p-0">
			<div class="overflow-x-auto">
				<Table>
					<TableHeader class="bg-muted/70">
						<TableRow>
							<TableHead class="px-3 text-xs">Sản phẩm</TableHead>
							<TableHead class="px-3 text-right text-xs">Tồn đầu</TableHead>
							<TableHead class="px-3 text-right text-xs">Đã nhập (Lượt)</TableHead>
							<TableHead class="px-3 text-right text-xs">Bán dự kiến</TableHead>
							<TableHead class="px-3 text-right text-xs">Dự báo cuối kỳ</TableHead>
							<TableHead class="px-3 text-right text-xs">Đủ hàng</TableHead>
							<TableHead class="px-3 text-right text-xs">Giá vốn BQ · Dự báo lô tới</TableHead>
							<TableHead class="px-3 text-right text-xs">Trạng thái</TableHead>
							<TableHead class="w-24 px-3 text-right text-xs"></TableHead>
						</TableRow>
					</TableHeader>
					<TableBody>
						{#each analysis.productResults.filter((p) => p.active) as prod (prod.id)}
							<TableRow>
								<TableCell class="px-3">
									<div class="text-xs font-semibold">{prod.name}</div>
									<div class="font-mono text-[10px] text-muted-foreground">{prod.sku}</div>
								</TableCell>
								<TableCell class="px-3 text-right tabular-nums text-xs">
									{formatQuantity(prod.inventory.openingStock)}
								</TableCell>
								<TableCell class="px-3 text-right tabular-nums text-xs">
									+{formatQuantity(prod.inventory.totalImportedQuantity)}
									<span class="text-[10px] text-muted-foreground">
										({prod.inventory.importBatchCount})
									</span>
								</TableCell>
								<TableCell class="px-3 text-right tabular-nums text-xs">
									{formatQuantity(Math.round(prod.effectiveQuantity))}
								</TableCell>
								<TableCell
									class={`px-3 text-right tabular-nums text-xs font-semibold ${
										prod.inventory.shortageQuantity > 0 ? 'text-loss' : 'text-profit'
									}`}
								>
									{#if prod.inventory.shortageQuantity > 0}
										-{formatQuantity(Math.ceil(prod.inventory.shortageQuantity))}
									{:else}
										{formatQuantity(Math.round(prod.inventory.projectedEndingStock))}
									{/if}
								</TableCell>
								<TableCell class="px-3 text-right tabular-nums text-xs text-muted-foreground">
									{prod.inventory.daysOfCover !== null
										? `~${Math.round(prod.inventory.daysOfCover)} ngày`
										: '—'}
								</TableCell>
								<TableCell class="px-3 text-right tabular-nums text-xs">
									<div class="font-medium">{formatVND(prod.inventory.weightedAverageUnitCost)}</div>
									{#if prod.inventory.predictedNextImportCost !== null}
										<div class="text-[10px] text-muted-foreground">
											Lô tới: {formatVND(prod.inventory.predictedNextImportCost)}
										</div>
									{/if}
								</TableCell>
								<TableCell class="px-3 text-right">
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
								<TableCell class="px-3 text-right">
									<Button
										type="button"
										size="xs"
										variant="outline"
										onclick={() => onOpenProductBatches(prod.id)}
									>
										Nhập lô
										<ArrowRight class="size-3" aria-hidden="true" />
									</Button>
								</TableCell>
							</TableRow>
						{:else}
							<TableRow>
								<TableCell colspan={9} class="py-8 text-center text-xs text-muted-foreground">
									Chưa có sản phẩm nào để dự báo tồn kho. Hãy thêm sản phẩm hoặc nạp dữ liệu mẫu (Prefill).
								</TableCell>
							</TableRow>
						{/each}
					</TableBody>
				</Table>
			</div>
		</CardContent>
	</Card>

	<!-- 3. Yếu tố điều chỉnh T, Q, S & Sai số dự báo -->
	<div class="grid items-start gap-4 lg:grid-cols-2">
		<Card class="border shadow-none">
			<CardHeader class="border-b px-5 py-3.5">
				<div class="flex items-center justify-between gap-2">
					<div>
						<CardTitle class="text-sm font-semibold">Các yếu tố điều chỉnh vận hành (T, Q, S)</CardTitle>
						<CardDescription class="text-xs">
							Khi chưa nhập phiếu nhập từng SP, mô hình ước tính từ T & Q; khi đã nhập lô thực tế, ưu tiên số liệu thực
						</CardDescription>
					</div>
					<Switch
						id="inv-adj-switch"
						aria-label="Bật yếu tố điều chỉnh T, Q, S"
						bind:checked={scenario.adjustments.enabled}
					/>
				</div>
			</CardHeader>

			<CardContent class="space-y-5 p-5">
				{#if scenario.adjustments.enabled}
					<div class="space-y-2.5">
						<div class="flex items-center justify-between gap-3">
							<Label for="inv-t" class="text-xs font-medium">1. Chu kỳ nhập hàng mặc định T (ngày)</Label>
							<Input
								id="inv-t"
								type="number"
								inputmode="numeric"
								min="1"
								max="90"
								bind:value={scenario.adjustments.importCycleDays}
								class="h-8 w-24 tabular-nums text-right text-xs"
							/>
						</div>
						<Slider
							type="single"
							min={1}
							max={60}
							step={1}
							bind:value={scenario.adjustments.importCycleDays}
						/>
					</div>

					<div class="space-y-2.5">
						<div class="flex items-center justify-between gap-3">
							<Label for="inv-q" class="text-xs font-medium">2. Quy mô lô nhập mặc định Q (sp/lần)</Label>
							<Input
								id="inv-q"
								type="number"
								inputmode="numeric"
								min="10"
								step="1"
								bind:value={scenario.adjustments.batchQuantity}
								class="h-8 w-24 tabular-nums text-right text-xs"
							/>
						</div>
						<Slider
							type="single"
							min={20}
							max={Math.max(1500, Math.round(analysis.effectiveQuantity * 2))}
							step={10}
							bind:value={scenario.adjustments.batchQuantity}
						/>
					</div>

					<div class="space-y-2.5">
						<div class="flex items-center justify-between gap-3">
							<Label for="inv-s" class="text-xs font-medium">3. Quy mô hoạt động S (hệ số)</Label>
							<Input
								id="inv-s"
								type="number"
								inputmode="decimal"
								min="0.25"
								max="10"
								step="0.25"
								bind:value={scenario.adjustments.operationScale}
								class="h-8 w-24 tabular-nums text-right text-xs"
							/>
						</div>
						<Slider
							type="single"
							min={0.5}
							max={4}
							step={0.25}
							bind:value={scenario.adjustments.operationScale}
						/>
						<p class="text-[11px] text-muted-foreground">
							Hệ số chi phí cố định theo quy mô S^0.85 = {analysis.costs.scaleMultiplier.toFixed(2)}x
						</p>
					</div>
				{:else}
					<div class="rounded-lg border border-dashed p-6 text-center text-xs text-muted-foreground">
						Đang chạy ở chế độ tiêu chuẩn (S = 1.0x). Bật công tắc để điều chỉnh T, Q và quy mô S.
					</div>
				{/if}
			</CardContent>
		</Card>

		<Card class="border shadow-none">
			<CardHeader class="border-b px-5 py-3.5">
				<CardTitle class="text-sm font-semibold">Biên độ sai số dự báo đầu vào</CardTitle>
				<CardDescription class="text-xs">
					Ước lượng vùng dao động lợi nhuận P ± ΔP bằng công thức sai số truyền lan
				</CardDescription>
			</CardHeader>
			<CardContent class="space-y-4 p-5">
				<div class="grid gap-4 sm:grid-cols-2">
					<div>
						<Label for="unc-p" class="text-xs">Sai số giá bán dự kiến (±%)</Label>
						<Input
							id="unc-p"
							type="number"
							inputmode="decimal"
							min="0"
							max="50"
							step="1"
							bind:value={scenario.uncertainty.pricePercent}
							class="mt-1.5 tabular-nums"
						/>
					</div>
					<div>
						<Label for="unc-x" class="text-xs">Sai số sản lượng tiêu thụ (±%)</Label>
						<Input
							id="unc-x"
							type="number"
							inputmode="decimal"
							min="0"
							max="50"
							step="1"
							bind:value={scenario.uncertainty.quantityPercent}
							class="mt-1.5 tabular-nums"
						/>
					</div>
					<div>
						<Label for="unc-a" class="text-xs">Biến động giá nhập hàng (±%)</Label>
						<Input
							id="unc-a"
							type="number"
							inputmode="decimal"
							min="0"
							max="50"
							step="1"
							bind:value={scenario.uncertainty.purchaseCostPercent}
							class="mt-1.5 tabular-nums"
						/>
					</div>
					<div>
						<Label for="unc-fix" class="text-xs">Biến động chi phí cố định (±%)</Label>
						<Input
							id="unc-fix"
							type="number"
							inputmode="decimal"
							min="0"
							max="50"
							step="1"
							bind:value={scenario.uncertainty.fixedCostPercent}
							class="mt-1.5 tabular-nums"
						/>
					</div>
				</div>

				<div class="grid grid-cols-2 gap-3 rounded-lg border bg-muted/40 p-3.5 text-xs">
					<div>
						<div class="text-[11px] text-muted-foreground">Sai số giới hạn (Worst-case)</div>
						<div class="mt-0.5 tabular-nums font-semibold">
							±{formatVND(analysis.errorPropagation.maxAbsoluteError)}
						</div>
					</div>
					<div>
						<div class="text-[11px] text-muted-foreground">Sai số thống kê (RSS)</div>
						<div class="mt-0.5 tabular-nums font-semibold">
							±{formatVND(analysis.errorPropagation.rssAbsoluteError)}
						</div>
					</div>
				</div>
			</CardContent>
		</Card>
	</div>
</div>
