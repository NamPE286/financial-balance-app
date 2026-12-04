<script lang="ts">
	import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '#lib/components/ui/card/index.js';
	import {
		formatCompactVND,
		formatPercent,
		formatVND,
		type FinancialAnalysisResult
	} from '#lib/finance';

	interface Props {
		analysis: FinancialAnalysisResult;
	}

	let { analysis }: Props = $props();

	let costRows = $derived([
		{
			key: 'A',
			label: 'A. Nhập hàng & giá vốn',
			amount: analysis.costs.groupA,
			share: analysis.costs.shares.groupA,
			color: 'bg-[var(--chart-3)]'
		},
		{
			key: 'B',
			label: 'B. Logistics & lưu trữ',
			amount: analysis.costs.groupB,
			share: analysis.costs.shares.groupB,
			color: 'bg-[var(--chart-4)]'
		},
		{
			key: 'C',
			label: 'C. Vận hành điểm bán',
			amount: analysis.costs.groupC,
			share: analysis.costs.shares.groupC,
			color: 'bg-[var(--chart-2)]'
		},
		{
			key: 'D',
			label: 'D. Quản lý, tài chính & rủi ro',
			amount: analysis.costs.groupD,
			share: analysis.costs.shares.groupD,
			color: 'bg-[var(--chart-5)]'
		}
	]);

	let maxSwing = $derived(Math.max(1, ...analysis.sensitivity.map((s) => s.swing)));
</script>

<div class="grid gap-4 lg:grid-cols-2">
	<!-- CƠ CẤU 4 NHÓM CHI PHÍ A, B, C, D -->
	<Card>
		<CardHeader class="pb-3">
			<CardTitle class="text-sm">Cơ cấu tổng chi phí theo 4 nhóm (A–D)</CardTitle>
			<CardDescription class="text-xs">
				Tổng chi phí: {formatVND(analysis.costs.total)} / tháng
			</CardDescription>
		</CardHeader>
		<CardContent class="space-y-4">
			<!-- Thanh tỷ trọng gộp -->
			<div class="flex h-3 w-full overflow-hidden rounded-full bg-muted">
				{#each costRows as row (row.key)}
					<div
						class={row.color}
						style={`width: ${Math.max(0, Math.min(100, row.share))}%`}
						title={`${row.label}: ${formatPercent(row.share)}`}
					></div>
				{/each}
			</div>

			<div class="space-y-3">
				{#each costRows as row (row.key)}
					<div class="space-y-1">
						<div class="flex items-center justify-between text-xs">
							<span class="flex items-center gap-2 font-medium">
								<span class={`size-2.5 rounded-full ${row.color}`}></span>
								{row.label}
							</span>
							<span class="font-mono">
								{formatVND(row.amount)}
								<span class="text-muted-foreground">({formatPercent(row.share)})</span>
							</span>
						</div>
						<div class="h-1.5 w-full overflow-hidden rounded-full bg-muted">
							<div
								class={`h-full rounded-full ${row.color}`}
								style={`width: ${Math.max(1, Math.min(100, row.share))}%`}
							></div>
						</div>
					</div>
				{/each}
			</div>
		</CardContent>
	</Card>

	<!-- PHÂN TÍCH ĐỘ NHẠY (±10%) -->
	<Card>
		<CardHeader class="pb-3">
			<CardTitle class="text-sm">Phân tích độ nhạy lợi nhuận (±10%)</CardTitle>
			<CardDescription class="text-xs">
				Xếp hạng các yếu tố tác động mạnh nhất lên cán cân lợi nhuận P
			</CardDescription>
		</CardHeader>
		<CardContent class="space-y-3">
			{#each analysis.sensitivity as item (item.id)}
				<div class="space-y-1">
					<div class="flex items-center justify-between gap-2 text-xs">
						<span class="font-medium">{item.label}</span>
						<span class="font-mono text-[11px] text-muted-foreground">
							Biên độ: {formatCompactVND(item.swing)}
						</span>
					</div>
					<div class="grid grid-cols-[1fr_auto_1fr] items-center gap-2 text-[10px]">
						<div class="flex items-center justify-end gap-1.5">
							<span class="font-mono text-muted-foreground">
								{item.profitAtMinus10 >= 0 ? '+' : ''}{formatCompactVND(item.profitAtMinus10)}
							</span>
							<div class="h-2 w-24 overflow-hidden rounded-full bg-muted">
								<div
									class={`ml-auto h-full rounded-full ${item.profitAtMinus10 >= 0 ? 'bg-emerald-500' : 'bg-rose-500'}`}
									style={`width: ${Math.min(100, (Math.abs(item.profitAtMinus10) / (maxSwing / 2)) * 100)}%`}
								></div>
							</div>
						</div>

						<span class="h-3 w-px bg-border" aria-hidden="true"></span>

						<div class="flex items-center gap-1.5">
							<div class="h-2 w-24 overflow-hidden rounded-full bg-muted">
								<div
									class={`h-full rounded-full ${item.profitAtPlus10 >= 0 ? 'bg-emerald-500' : 'bg-rose-500'}`}
									style={`width: ${Math.min(100, (Math.abs(item.profitAtPlus10) / (maxSwing / 2)) * 100)}%`}
								></div>
							</div>
							<span class="font-mono text-muted-foreground">
								{item.profitAtPlus10 >= 0 ? '+' : ''}{formatCompactVND(item.profitAtPlus10)}
							</span>
						</div>
					</div>
				</div>
			{/each}
			<p class="pt-1 text-[11px] text-muted-foreground">
				Trái: khi yếu tố giảm 10% · Phải: khi yếu tố tăng 10%
			</p>
		</CardContent>
	</Card>
</div>
