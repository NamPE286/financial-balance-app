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
		type FinancialAnalysisResult,
		type FinancialScenarioInput
	} from '#lib/finance';
	import { ArrowRight, Calculator, Package, ReceiptText, Sparkles } from '@lucide/svelte';

	interface Props {
		scenario: FinancialScenarioInput;
		analysis: FinancialAnalysisResult;
		onNavigate: (section: AppSection) => void;
		onApplyOptimalPrice: (optimalPrice: number) => void;
	}

	let {
		scenario = $bindable(),
		analysis,
		onNavigate,
		onApplyOptimalPrice
	}: Props = $props();

	let costSummary = $derived([
		{ key: 'A', label: 'A. Nhập hàng & giá vốn', amount: analysis.costs.groupA, share: analysis.costs.shares.groupA, color: 'bg-[var(--chart-3)]' },
		{ key: 'B', label: 'B. Logistics & lưu trữ', amount: analysis.costs.groupB, share: analysis.costs.shares.groupB, color: 'bg-[var(--chart-4)]' },
		{ key: 'C', label: 'C. Vận hành điểm bán', amount: analysis.costs.groupC, share: analysis.costs.shares.groupC, color: 'bg-[var(--chart-2)]' },
		{ key: 'D', label: 'D. Quản lý & rủi ro', amount: analysis.costs.groupD, share: analysis.costs.shares.groupD, color: 'bg-[var(--chart-5)]' }
	]);

	let clampedProgress = $derived(Math.max(0, Math.min(100, analysis.quantityBreakEven.attainmentPercent)));
</script>

<div class="space-y-4">
	<!-- 1. Bảng Kết quả kinh doanh dự kiến (Sapo Hero Card) -->
	<SummaryCards {scenario} {analysis} />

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
							Gợi ý giá tối ưu p* = {formatVND(analysis.priceBreakEven.optimalPrice)}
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
						/ Hòa vốn x*:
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

	<!-- 4. Lưới 2 cột: Biểu đồ Cán cân (trái) + Cơ cấu chi phí & Lối tắt thao tác (phải) -->
	<div class="grid items-start gap-4 xl:grid-cols-[1fr_360px]">
		<BreakEvenChart {scenario} {analysis} mode="both" {onApplyOptimalPrice} />

		<div class="space-y-4">
			<!-- Tóm tắt 4 nhóm chi phí -->
			<Card class="border shadow-none">
				<CardHeader class="border-b px-5 py-3.5">
					<div class="flex items-center justify-between gap-2">
						<div>
							<CardTitle class="text-sm font-semibold">Cơ cấu chi phí tháng này</CardTitle>
							<CardDescription class="text-xs">
								Tổng: {formatVND(analysis.costs.total)}
							</CardDescription>
						</div>
						<Button
							type="button"
							variant="ghost"
							size="xs"
							onclick={() => onNavigate('costs')}
						>
							Sổ chi phí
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

			<!-- Tác vụ quản trị nhanh (Sapo Quick Actions card) -->
			<Card class="border shadow-none">
				<CardHeader class="border-b px-5 py-3.5">
					<CardTitle class="text-sm font-semibold">Lối tắt quản lý</CardTitle>
				</CardHeader>
				<CardContent class="divide-y p-0">
					<button
						type="button"
						onclick={() => onNavigate('products')}
						class="flex w-full items-center justify-between gap-3 px-5 py-3 text-left transition-colors hover:bg-muted/60"
					>
						<div class="flex items-center gap-3">
							<span class="flex size-8 items-center justify-center rounded-lg bg-sky-100 text-sky-600 dark:bg-sky-500/15 dark:text-sky-400">
								<Package class="size-4" aria-hidden="true" />
							</span>
							<div>
								<div class="text-xs font-semibold text-foreground">Điều chỉnh giá bán & hàm cầu</div>
								<div class="text-[11px] text-muted-foreground">
									Giá hiện tại: {formatVND(scenario.product.price)}
								</div>
							</div>
						</div>
						<ArrowRight class="size-4 text-muted-foreground" aria-hidden="true" />
					</button>

					<button
						type="button"
						onclick={() => onNavigate('costs')}
						class="flex w-full items-center justify-between gap-3 px-5 py-3 text-left transition-colors hover:bg-muted/60"
					>
						<div class="flex items-center gap-3">
							<span class="flex size-8 items-center justify-center rounded-lg bg-amber-100 text-amber-600 dark:bg-amber-500/15 dark:text-amber-400">
								<ReceiptText class="size-4" aria-hidden="true" />
							</span>
							<div>
								<div class="text-xs font-semibold text-foreground">Cập nhật Sổ chi phí (A–D)</div>
								<div class="text-[11px] text-muted-foreground">
									Giá vốn, chiết khấu nội suy, mặt bằng, phí sàn
								</div>
							</div>
						</div>
						<ArrowRight class="size-4 text-muted-foreground" aria-hidden="true" />
					</button>

					<button
						type="button"
						onclick={() => onNavigate('reports')}
						class="flex w-full items-center justify-between gap-3 px-5 py-3 text-left transition-colors hover:bg-muted/60"
					>
						<div class="flex items-center gap-3">
							<span class="flex size-8 items-center justify-center rounded-lg bg-violet-100 text-violet-600 dark:bg-violet-500/15 dark:text-violet-400">
								<Calculator class="size-4" aria-hidden="true" />
							</span>
							<div>
								<div class="text-xs font-semibold text-foreground">Xem độ nhạy & rủi ro sai số</div>
								<div class="text-[11px] text-muted-foreground">
									Yếu tố tác động mạnh nhất: {analysis.sensitivity[0]?.label ?? '—'}
								</div>
							</div>
						</div>
						<ArrowRight class="size-4 text-muted-foreground" aria-hidden="true" />
					</button>
				</CardContent>
			</Card>
		</div>
	</div>
</div>
