<script lang="ts">
	import { Badge } from '#lib/components/ui/badge/index.js';
	import { Button } from '#lib/components/ui/button/index.js';
	import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '#lib/components/ui/card/index.js';
	import BreakEvenChart from './BreakEvenChart.svelte';
	import SummaryCards from './SummaryCards.svelte';
	import WhatIfSimulator from './WhatIfSimulator.svelte';
	import type { AppSection } from './nav-types.js';
	import {
		formatPercent,
		formatQuantity,
		formatVND,
		PRESET_SCENARIOS,
		type FinancialAnalysisResult,
		type FinancialScenarioInput
	} from '#lib/finance';
	import {
		AlertTriangle,
		ArrowRight,
		Calculator,
		Package,
		Plus,
		ReceiptText,
		Sparkles,
		Store,
		Warehouse
	} from '@lucide/svelte';

	interface Props {
		scenario: FinancialScenarioInput;
		analysis: FinancialAnalysisResult;
		onNavigate: (section: AppSection) => void;
		onSelectPreset: (presetId: string) => void;
		onApplyOptimalPrice: (optimalPrice: number) => void;
	}

	let {
		scenario = $bindable(),
		analysis,
		onNavigate,
		onSelectPreset,
		onApplyOptimalPrice
	}: Props = $props();

	let costSummary = $derived([
		{ key: 'A', label: 'A. Nhập hàng & giá vốn', amount: analysis.costs.groupA, share: analysis.costs.shares.groupA, color: 'bg-[var(--chart-3)]' },
		{ key: 'B', label: 'B. Logistics & lưu trữ', amount: analysis.costs.groupB, share: analysis.costs.shares.groupB, color: 'bg-[var(--chart-4)]' },
		{ key: 'C', label: 'C. Vận hành điểm bán', amount: analysis.costs.groupC, share: analysis.costs.shares.groupC, color: 'bg-[var(--chart-2)]' },
		{ key: 'D', label: 'D. Quản lý & rủi ro', amount: analysis.costs.groupD, share: analysis.costs.shares.groupD, color: 'bg-[var(--chart-5)]' }
	]);

	let topProducts = $derived(
		[...analysis.productResults]
			.filter((p) => p.active)
			.sort((a, b) => b.revenue - a.revenue)
			.slice(0, 5)
	);

	let clampedProgress = $derived(Math.max(0, Math.min(100, analysis.quantityBreakEven.attainmentPercent)));
</script>

{#if analysis.isEmptyDemo}
	<!-- TRẠNG THÁI TRỐNG MẶC ĐỊNH ĐỂ DEMO -->
	<div class="space-y-4">
		<Card class="border shadow-none">
			<CardContent class="p-6 sm:p-8">
				<div class="max-w-2xl space-y-2">
					<Badge variant="secondary">Chế độ khởi tạo trống · Sẵn sàng demo</Badge>
					<h2 class="text-xl font-bold tracking-tight text-foreground">
						Bắt đầu lập bài toán Cân bằng tài chính cho cửa hàng
					</h2>
					<p class="text-sm text-muted-foreground">
						Dữ liệu đang để trống để bạn tự thêm từng sản phẩm (kèm tồn kho đầu kỳ và các lượt
						nhập hàng), tạo phiếu chi trong Sổ quỹ, hoặc nạp nhanh một bộ dữ liệu mẫu (Prefill) bên
						dưới để xem dự báo tức thì.
					</p>
				</div>

				<div class="mt-6 grid gap-3 sm:grid-cols-3">
					<button
						type="button"
						onclick={() => onNavigate('products')}
						class="flex flex-col items-start gap-2 rounded-xl border bg-card p-4 text-left transition-colors hover:border-primary hover:bg-sky-50/40 dark:hover:bg-sky-500/10"
					>
						<span class="flex size-9 items-center justify-center rounded-lg bg-sky-100 text-sky-600 dark:bg-sky-500/15 dark:text-sky-400">
							<Package class="size-4.5" aria-hidden="true" />
						</span>
						<div class="text-sm font-semibold">1. Thêm sản phẩm & tồn kho</div>
						<p class="text-xs text-muted-foreground">
							Nhập giá bán p, giá vốn, tồn đầu kỳ, các lượt nhập hàng và hàm cầu D(p).
						</p>
						<span class="mt-auto inline-flex items-center gap-1 pt-1 text-xs font-medium text-primary">
							<Plus class="size-3.5" aria-hidden="true" />
							Mở Danh sách sản phẩm
						</span>
					</button>

					<button
						type="button"
						onclick={() => onNavigate('costs')}
						class="flex flex-col items-start gap-2 rounded-xl border bg-card p-4 text-left transition-colors hover:border-primary hover:bg-sky-50/40 dark:hover:bg-sky-500/10"
					>
						<span class="flex size-9 items-center justify-center rounded-lg bg-amber-100 text-amber-600 dark:bg-amber-500/15 dark:text-amber-400">
							<ReceiptText class="size-4.5" aria-hidden="true" />
						</span>
						<div class="text-sm font-semibold">2. Tạo phiếu chi Sổ quỹ</div>
						<p class="text-xs text-muted-foreground">
							Khai báo các khoản chi cố định, theo sản lượng, % doanh thu ở 4 nhóm A–D.
						</p>
						<span class="mt-auto inline-flex items-center gap-1 pt-1 text-xs font-medium text-primary">
							<Plus class="size-3.5" aria-hidden="true" />
							Mở Sổ quỹ & Chi phí
						</span>
					</button>

					<button
						type="button"
						onclick={() => onNavigate('inventory')}
						class="flex flex-col items-start gap-2 rounded-xl border bg-card p-4 text-left transition-colors hover:border-primary hover:bg-sky-50/40 dark:hover:bg-sky-500/10"
					>
						<span class="flex size-9 items-center justify-center rounded-lg bg-violet-100 text-violet-600 dark:bg-violet-500/15 dark:text-violet-400">
							<Warehouse class="size-4.5" aria-hidden="true" />
						</span>
						<div class="text-sm font-semibold">3. Theo dõi Kho & Dự báo</div>
						<p class="text-xs text-muted-foreground">
							Xem dự báo tồn cuối kỳ, cảnh báo hụt hàng và cấu hình yếu tố T, Q, S.
						</p>
						<span class="mt-auto inline-flex items-center gap-1 pt-1 text-xs font-medium text-primary">
							Mở Kho & Nhập hàng
							<ArrowRight class="size-3.5" aria-hidden="true" />
						</span>
					</button>
				</div>
			</CardContent>
		</Card>

		<!-- NẠP NHANH DỮ LIỆU MẪU (PREFILL) -->
		<Card class="border shadow-none">
			<CardHeader class="border-b px-5 py-3.5">
				<div class="flex items-center gap-2">
					<Sparkles class="size-4 text-primary" aria-hidden="true" />
					<CardTitle class="text-sm font-semibold">Hoặc nạp nhanh bộ dữ liệu mẫu (Prefill Data)</CardTitle>
				</div>
				<CardDescription class="text-xs">
					Mỗi bộ mẫu đã điền sẵn danh mục nhiều sản phẩm, tồn kho đầu kỳ, nhiều lượt nhập lô và sổ chi phí đầy đủ
				</CardDescription>
			</CardHeader>
			<CardContent class="grid gap-4 p-5 md:grid-cols-3">
				{#each PRESET_SCENARIOS as preset (preset.id)}
					<div class="flex flex-col justify-between rounded-xl border bg-muted/20 p-4">
						<div>
							<div class="flex items-center gap-2">
								<Store class="size-4 text-primary" aria-hidden="true" />
								<h3 class="text-sm font-semibold text-foreground">{preset.name}</h3>
							</div>
							<p class="mt-1.5 text-xs text-muted-foreground">{preset.description}</p>
							<div class="mt-3 flex flex-wrap gap-1.5 text-[11px]">
								<Badge variant="outline">{preset.products.length} sản phẩm</Badge>
								<Badge variant="outline">
									{preset.products.reduce((s, p) => s + p.importBatches.length, 0)} lượt nhập
								</Badge>
								<Badge variant="outline">{preset.costItems.length} phiếu chi</Badge>
							</div>
						</div>
						<Button
							type="button"
							size="sm"
							class="mt-4 w-full"
							onclick={() => onSelectPreset(preset.id)}
						>
							<Sparkles class="size-3.5" aria-hidden="true" />
							Prefill dữ liệu này
						</Button>
					</div>
				{/each}
			</CardContent>
		</Card>
	</div>
{:else}
	<div class="space-y-4">
		<!-- 1. Bảng Kết quả kinh doanh dự kiến (Sapo Hero Card) -->
		<SummaryCards {scenario} {analysis} />

		<!-- Cảnh báo tồn kho / thiếu hàng dự kiến nếu có -->
		{#if analysis.inventorySummary.stockoutProductCount > 0}
			<Card class="border-amber-300 bg-amber-50/70 shadow-none dark:border-amber-500/30 dark:bg-amber-500/10">
				<CardContent class="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5">
					<div class="flex items-center gap-2.5 text-xs">
						<AlertTriangle class="size-4 shrink-0 text-amber-600 dark:text-amber-400" aria-hidden="true" />
						<span>
							<strong>Cảnh báo dự báo thiếu hàng:</strong> Có
							<strong>{analysis.inventorySummary.stockoutProductCount}</strong> sản phẩm dự kiến hụt tổng cộng
							<strong>{formatQuantity(Math.ceil(analysis.inventorySummary.totalShortageQuantity))} sp</strong>
							so với sản lượng bán dự kiến trong tháng.
						</span>
					</div>
					<Button
						type="button"
						size="xs"
						variant="outline"
						onclick={() => onNavigate('inventory')}
					>
						Xem dự báo Kho & Nhập hàng
						<ArrowRight class="size-3" aria-hidden="true" />
					</Button>
				</CardContent>
			</Card>
		{/if}

		<!-- 2. Thanh tiến độ Điểm cân bằng tài chính (Hòa vốn) -->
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

					<div class="flex flex-wrap items-center gap-2">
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
						<Button
							type="button"
							size="sm"
							variant="outline"
							onclick={() => onNavigate('algorithms')}
						>
							<Calculator class="size-3.5" aria-hidden="true" />
							Xem chi tiết thuật toán
						</Button>
					</div>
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

		<!-- 3. Thanh trượt giả lập nhanh What-if -->
		<WhatIfSimulator bind:scenario {analysis} />

		<!-- 4. Lưới 2 cột: Biểu đồ Cán cân (trái) + Top sản phẩm & Cơ cấu chi phí (phải) -->
		<div class="grid items-start gap-4 xl:grid-cols-[1fr_370px]">
			<BreakEvenChart {scenario} {analysis} mode="both" {onApplyOptimalPrice} />

			<div class="space-y-4">
				<!-- Top sản phẩm & dự báo tồn kho cuối kỳ -->
				<Card class="border shadow-none">
					<CardHeader class="border-b px-5 py-3.5">
						<div class="flex items-center justify-between gap-2">
							<div>
								<CardTitle class="text-sm font-semibold">Sản phẩm & Dự báo tồn cuối kỳ</CardTitle>
								<CardDescription class="text-xs">
									{analysis.activeProductCount} SP đang bán · {analysis.inventorySummary.totalImportBatches} lượt nhập
								</CardDescription>
							</div>
							<Button
								type="button"
								variant="ghost"
								size="xs"
								onclick={() => onNavigate('products')}
							>
								Danh sách SP
								<ArrowRight class="size-3" aria-hidden="true" />
							</Button>
						</div>
					</CardHeader>
					<CardContent class="divide-y p-0">
						{#each topProducts as prod (prod.id)}
							<div class="flex items-center justify-between gap-3 px-5 py-2.5 text-xs">
								<div class="min-w-0">
									<div class="truncate font-medium text-foreground">{prod.name}</div>
									<div class="text-[11px] text-muted-foreground">
										{prod.sku} · Sẵn có {formatQuantity(prod.inventory.availableStock)} sp ·
										{#if prod.inventory.shortageQuantity > 0}
											<span class="font-medium text-loss">
												Thiếu {formatQuantity(Math.ceil(prod.inventory.shortageQuantity))} sp
											</span>
										{:else}
											<span>
												Còn ~{formatQuantity(Math.round(prod.inventory.projectedEndingStock))} sp
											</span>
										{/if}
									</div>
								</div>
								<div class="shrink-0 text-right">
									<div class="tabular-nums font-semibold text-foreground">
										{formatVND(prod.revenue)}
									</div>
									<div class="text-[10px] text-muted-foreground">
										xᵢ* = {prod.breakEvenQuantity !== null
											? `${formatQuantity(Math.ceil(prod.breakEvenQuantity))} sp`
											: '—'}
									</div>
								</div>
							</div>
						{/each}
					</CardContent>
				</Card>

				<!-- Tóm tắt 4 nhóm chi phí -->
				<Card class="border shadow-none">
					<CardHeader class="border-b px-5 py-3.5">
						<div class="flex items-center justify-between gap-2">
							<div>
								<CardTitle class="text-sm font-semibold">Cơ cấu Sổ quỹ chi phí</CardTitle>
								<CardDescription class="text-xs">
									Tổng chi: {formatVND(analysis.costs.total)}
								</CardDescription>
							</div>
							<Button
								type="button"
								variant="ghost"
								size="xs"
								onclick={() => onNavigate('costs')}
							>
								Mở Sổ quỹ
								<ArrowRight class="size-3" aria-hidden="true" />
							</Button>
						</div>
					</CardHeader>
					<CardContent class="space-y-3.5 p-5">
						<div class="flex h-2.5 w-full overflow-hidden rounded-full bg-muted">
							{#each costSummary as row (row.key)}
								<div
									class={row.color}
									style={`width: ${Math.max(0, Math.min(100, row.share))}%`}
								></div>
							{/each}
						</div>

						<div class="space-y-2.5">
							{#each costSummary as row (row.key)}
								<div class="flex items-center justify-between gap-2 text-xs">
									<span class="flex items-center gap-2 text-muted-foreground">
										<span class={`size-2.5 shrink-0 rounded-full ${row.color}`}></span>
										{row.label}
									</span>
									<span class="tabular-nums font-medium text-foreground">
										{formatVND(row.amount)}
										<span class="text-[11px] font-normal text-muted-foreground">
											({formatPercent(row.share, 0)})
										</span>
									</span>
								</div>
							{/each}
						</div>
					</CardContent>
				</Card>
			</div>
		</div>
	</div>
{/if}
