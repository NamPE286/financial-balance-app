<script lang="ts">
	import { Badge } from '#lib/components/ui/badge/index.js';
	import { Card, CardContent, CardHeader, CardTitle } from '#lib/components/ui/card/index.js';
	import {
		formatCompactVND,
		formatPercent,
		formatQuantity,
		formatVND,
		type FinancialAnalysisResult,
		type FinancialScenarioInput
	} from '#lib/finance';
	import {
		ArrowDownRight,
		ArrowUpRight,
		CircleDollarSign,
		Minus,
		Receipt,
		Target,
		TrendingUp
	} from '@lucide/svelte';

	interface Props {
		scenario: FinancialScenarioInput;
		analysis: FinancialAnalysisResult;
	}

	let { scenario, analysis }: Props = $props();
</script>

<Card class="border shadow-none">
	<CardHeader class="border-b px-5 py-3.5">
		<div class="flex flex-wrap items-center justify-between gap-2">
			<CardTitle class="text-sm font-semibold">Kết quả kinh doanh dự kiến trong tháng</CardTitle>
			<span class="text-xs text-muted-foreground">
				<strong class="text-foreground">{analysis.activeProductCount}</strong> sản phẩm đang bán ·
				<strong class="text-foreground">{analysis.activeCostItemCount}</strong> phiếu chi · Kịch bản:
				<strong class="text-foreground">{scenario.name}</strong>
			</span>
		</div>
	</CardHeader>

	<CardContent class="p-0">
		<div class="grid divide-y sm:grid-cols-2 sm:divide-y-0 xl:grid-cols-4 xl:divide-x">
			<!-- 1. Doanh thu dự kiến -->
			<div class="flex items-start gap-3.5 p-5">
				<div
					class="flex size-10 shrink-0 items-center justify-center rounded-full bg-sky-100 text-sky-600 dark:bg-sky-500/15 dark:text-sky-400"
				>
					<TrendingUp class="size-5" aria-hidden="true" />
				</div>
				<div class="min-w-0 space-y-1">
					<div class="text-xs font-medium text-muted-foreground">Doanh thu dự kiến (R)</div>
					<div class="tabular-nums text-xl font-bold tracking-tight text-foreground">
						{formatVND(analysis.revenue)}
					</div>
					<div class="text-[11px] text-muted-foreground">
						{formatQuantity(Math.round(analysis.effectiveQuantity))} sp · Giá BQ {formatVND(
							analysis.weightedAveragePrice
						)}
					</div>
				</div>
			</div>

			<!-- 2. Tổng chi phí vận hành -->
			<div class="flex items-start gap-3.5 p-5">
				<div
					class="flex size-10 shrink-0 items-center justify-center rounded-full bg-amber-100 text-amber-600 dark:bg-amber-500/15 dark:text-amber-400"
				>
					<Receipt class="size-5" aria-hidden="true" />
				</div>
				<div class="min-w-0 space-y-1">
					<div class="text-xs font-medium text-muted-foreground">Tổng chi phí (A–D)</div>
					<div class="tabular-nums text-xl font-bold tracking-tight text-foreground">
						{formatVND(analysis.costs.total)}
					</div>
					<div class="flex flex-wrap items-center gap-1.5 text-[11px] text-muted-foreground">
						<span>
							Giá vốn: <strong class="text-foreground">{formatCompactVND(analysis.costs.productsCogs)}</strong>
						</span>
						<Badge variant="secondary" class="h-4 px-1.5 text-[10px]">
							{analysis.activeCostItemCount} phiếu chi
						</Badge>
					</div>
				</div>
			</div>

			<!-- 3. Cán cân lợi nhuận -->
			<div class="flex items-start gap-3.5 p-5">
				<div
					class={`flex size-10 shrink-0 items-center justify-center rounded-full ${
						analysis.balanceStatus === 'profit'
							? 'bg-emerald-100 text-emerald-600 dark:bg-emerald-500/15 dark:text-emerald-400'
							: analysis.balanceStatus === 'loss'
								? 'bg-rose-100 text-rose-600 dark:bg-rose-500/15 dark:text-rose-400'
								: 'bg-muted text-muted-foreground'
					}`}
				>
					<CircleDollarSign class="size-5" aria-hidden="true" />
				</div>
				<div class="min-w-0 space-y-1">
					<div class="text-xs font-medium text-muted-foreground">Cán cân lợi nhuận (P)</div>
					<div
						class="tabular-nums text-xl font-bold tracking-tight"
						class:text-profit={analysis.balanceStatus === 'profit'}
						class:text-loss={analysis.balanceStatus === 'loss'}
					>
						{formatVND(analysis.profit)}
					</div>
					<div class="flex flex-wrap items-center gap-1.5 text-[11px]">
						{#if analysis.balanceStatus === 'profit'}
							<span class="inline-flex items-center gap-0.5 rounded bg-emerald-50 px-1.5 py-0.5 font-medium text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300">
								<ArrowUpRight class="size-3" aria-hidden="true" />
								Lãi {formatPercent(analysis.profitMarginPercent)}
							</span>
						{:else if analysis.balanceStatus === 'loss'}
							<span class="inline-flex items-center gap-0.5 rounded bg-rose-50 px-1.5 py-0.5 font-medium text-rose-700 dark:bg-rose-500/15 dark:text-rose-300">
								<ArrowDownRight class="size-3" aria-hidden="true" />
								Lỗ {formatPercent(analysis.profitMarginPercent)}
							</span>
						{:else}
							<span class="inline-flex items-center gap-0.5 rounded bg-muted px-1.5 py-0.5 font-medium text-muted-foreground">
								<Minus class="size-3" aria-hidden="true" />
								Hòa vốn
							</span>
						{/if}
						<span class="text-muted-foreground">
							±{formatCompactVND(analysis.errorPropagation.rssAbsoluteError)}
						</span>
					</div>
				</div>
			</div>

			<!-- 4. Điểm cân bằng tài chính -->
			<div class="flex items-start gap-3.5 p-5">
				<div
					class="flex size-10 shrink-0 items-center justify-center rounded-full bg-violet-100 text-violet-600 dark:bg-violet-500/15 dark:text-violet-400"
				>
					<Target class="size-5" aria-hidden="true" />
				</div>
				<div class="min-w-0 space-y-1">
					<div class="text-xs font-medium text-muted-foreground">Điểm hòa vốn toàn CH (X*)</div>
					<div class="tabular-nums text-xl font-bold tracking-tight text-foreground">
						{#if analysis.quantityBreakEven.breakEvenQuantity !== null}
							{formatQuantity(Math.ceil(analysis.quantityBreakEven.breakEvenQuantity))}
							<span class="text-xs font-normal text-muted-foreground">sp</span>
						{:else}
							<span class="text-loss">Không đạt</span>
						{/if}
					</div>
					<div class="text-[11px] text-muted-foreground">
						{#if analysis.quantityBreakEven.safetyMarginPercent !== null}
							Biên an toàn:
							<strong
								class={analysis.quantityBreakEven.safetyMarginPercent >= 0
									? 'text-profit'
									: 'text-loss'}
							>
								{formatPercent(analysis.quantityBreakEven.safetyMarginPercent)}
							</strong>
						{:else}
							Biên lợi nhuận đang âm
						{/if}
					</div>
				</div>
			</div>
		</div>
	</CardContent>
</Card>
