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
	import { ArrowDownRight, ArrowUpRight, Minus, Scale, Target, TrendingUp, Wallet } from '@lucide/svelte';

	interface Props {
		scenario: FinancialScenarioInput;
		analysis: FinancialAnalysisResult;
	}

	let { scenario, analysis }: Props = $props();
</script>

<section aria-label="Tổng quan cán cân tài chính" class="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
	<!-- Cán cân Lợi nhuận -->
	<Card class="relative overflow-hidden">
		<CardHeader class="flex flex-row items-center justify-between space-y-0 pb-2">
			<CardTitle class="text-xs font-medium text-muted-foreground">
				Cán cân lợi nhuận (P = R - C)
			</CardTitle>
			<Scale class="size-4 text-muted-foreground" aria-hidden="true" />
		</CardHeader>
		<CardContent class="space-y-2">
			<div class="flex items-baseline justify-between gap-2">
				<span
					class="text-2xl font-bold tracking-tight"
					class:text-profit={analysis.balanceStatus === 'profit'}
					class:text-loss={analysis.balanceStatus === 'loss'}
				>
					{formatVND(analysis.profit)}
				</span>
			</div>

			<div class="flex flex-wrap items-center gap-2 text-xs">
				{#if analysis.balanceStatus === 'profit'}
					<Badge class="gap-1 bg-emerald-600 text-white hover:bg-emerald-600 dark:bg-emerald-500/20 dark:text-emerald-300">
						<ArrowUpRight class="size-3" aria-hidden="true" />
						Có lãi ({formatPercent(analysis.profitMarginPercent)})
					</Badge>
				{:else if analysis.balanceStatus === 'loss'}
					<Badge variant="destructive" class="gap-1">
						<ArrowDownRight class="size-3" aria-hidden="true" />
						Đang lỗ ({formatPercent(analysis.profitMarginPercent)})
					</Badge>
				{:else}
					<Badge variant="secondary" class="gap-1">
						<Minus class="size-3" aria-hidden="true" />
						Cân bằng (~0)
					</Badge>
				{/if}
			</div>

			<p class="text-[11px] text-muted-foreground">
				Biên sai số (RSS): ±{formatCompactVND(analysis.errorPropagation.rssAbsoluteError)}
			</p>
		</CardContent>
	</Card>

	<!-- Điểm cân bằng tài chính -->
	<Card>
		<CardHeader class="flex flex-row items-center justify-between space-y-0 pb-2">
			<CardTitle class="text-xs font-medium text-muted-foreground">
				Điểm cân bằng tài chính (x*)
			</CardTitle>
			<Target class="size-4 text-muted-foreground" aria-hidden="true" />
		</CardHeader>
		<CardContent class="space-y-2">
			<div class="text-2xl font-bold tracking-tight">
				{#if analysis.quantityBreakEven.breakEvenQuantity !== null}
					{formatQuantity(Math.ceil(analysis.quantityBreakEven.breakEvenQuantity))}
					<span class="text-sm font-normal text-muted-foreground">sp/tháng</span>
				{:else}
					<span class="text-loss">Không đạt</span>
				{/if}
			</div>

			<div class="flex flex-wrap items-center gap-1.5 text-xs">
				{#if analysis.quantityBreakEven.safetyMarginPercent !== null}
					<Badge
						variant={analysis.quantityBreakEven.safetyMarginPercent >= 0
							? 'secondary'
							: 'destructive'}
					>
						Biên an toàn: {formatPercent(analysis.quantityBreakEven.safetyMarginPercent)}
					</Badge>
				{/if}
			</div>

			<p class="text-[11px] text-muted-foreground">
				{analysis.quantityBreakEven.note}
			</p>
		</CardContent>
	</Card>

	<!-- Doanh thu dự kiến -->
	<Card>
		<CardHeader class="flex flex-row items-center justify-between space-y-0 pb-2">
			<CardTitle class="text-xs font-medium text-muted-foreground">
				Doanh thu dự kiến (R = p·x)
			</CardTitle>
			<TrendingUp class="size-4 text-muted-foreground" aria-hidden="true" />
		</CardHeader>
		<CardContent class="space-y-2">
			<div class="text-2xl font-bold tracking-tight">
				{formatVND(analysis.revenue)}
			</div>
			<div class="flex flex-wrap items-center gap-1.5 text-xs text-muted-foreground">
				<span>Giá: <strong class="text-foreground">{formatVND(scenario.product.price)}</strong></span>
				<span>·</span>
				<span>
					SL: <strong class="text-foreground">{formatQuantity(analysis.effectiveQuantity)}</strong>
					{#if scenario.product.demandMode === 'fitted'}
						<span class="text-[11px]">(từ D(p))</span>
					{/if}
				</span>
			</div>
			<p class="text-[11px] text-muted-foreground">
				Lợi nhuận biên (dP/dx): {formatVND(analysis.marginalProfit)}/sp
			</p>
		</CardContent>
	</Card>

	<!-- Tổng chi phí -->
	<Card>
		<CardHeader class="flex flex-row items-center justify-between space-y-0 pb-2">
			<CardTitle class="text-xs font-medium text-muted-foreground">
				Tổng chi phí vận hành (C)
			</CardTitle>
			<Wallet class="size-4 text-muted-foreground" aria-hidden="true" />
		</CardHeader>
		<CardContent class="space-y-2">
			<div class="text-2xl font-bold tracking-tight">
				{formatVND(analysis.costs.total)}
			</div>
			<div class="flex flex-wrap items-center gap-1.5 text-xs text-muted-foreground">
				<span>
					Giá vốn TB:
					<strong class="text-foreground">
						{formatVND(analysis.costs.effectiveUnitPurchaseCost)}/sp
					</strong>
				</span>
				{#if scenario.costA.useTieredWholesale}
					<Badge variant="outline" class="text-[10px]">Nội suy bậc</Badge>
				{/if}
			</div>
			<p class="text-[11px] text-muted-foreground">
				Chi phí biên (dC/dx): {formatVND(analysis.marginalCost)}/sp
			</p>
		</CardContent>
	</Card>
</section>
