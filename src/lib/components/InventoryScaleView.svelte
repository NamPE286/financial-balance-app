<script lang="ts">
	import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '#lib/components/ui/card/index.js';
	import { Input } from '#lib/components/ui/input/index.js';
	import { Label } from '#lib/components/ui/label/index.js';
	import { Slider } from '#lib/components/ui/slider/index.js';
	import { Switch } from '#lib/components/ui/switch/index.js';
	import {
		formatQuantity,
		formatVND,
		type FinancialAnalysisResult,
		type FinancialScenarioInput
	} from '#lib/finance';
	import { Boxes, CalendarClock, Layers, ShieldAlert } from '@lucide/svelte';

	interface Props {
		scenario: FinancialScenarioInput;
		analysis: FinancialAnalysisResult;
	}

	let { scenario = $bindable(), analysis }: Props = $props();
</script>

<div class="space-y-4">
	<!-- KPI Kho vận & Quy mô -->
	<Card class="border shadow-none">
		<CardContent class="p-0">
			<div class="grid divide-y sm:grid-cols-2 sm:divide-y-0 xl:grid-cols-4 xl:divide-x">
				<div class="flex items-start gap-3 p-4">
					<span class="flex size-9 shrink-0 items-center justify-center rounded-full bg-sky-100 text-sky-600 dark:bg-sky-500/15 dark:text-sky-400">
						<CalendarClock class="size-4.5" aria-hidden="true" />
					</span>
					<div>
						<div class="text-xs text-muted-foreground">Số lần nhập hàng / tháng</div>
						<div class="mt-0.5 tabular-nums text-lg font-bold">
							{analysis.costs.ordersPerMonth.toFixed(1)} <span class="text-xs font-normal text-muted-foreground">lần</span>
						</div>
					</div>
				</div>

				<div class="flex items-start gap-3 p-4">
					<span class="flex size-9 shrink-0 items-center justify-center rounded-full bg-amber-100 text-amber-600 dark:bg-amber-500/15 dark:text-amber-400">
						<Boxes class="size-4.5" aria-hidden="true" />
					</span>
					<div>
						<div class="text-xs text-muted-foreground">Tồn kho bình quân</div>
						<div class="mt-0.5 tabular-nums text-lg font-bold">
							{formatQuantity(Math.round(analysis.costs.averageInventory))} <span class="text-xs font-normal text-muted-foreground">sp</span>
						</div>
					</div>
				</div>

				<div class="flex items-start gap-3 p-4">
					<span class="flex size-9 shrink-0 items-center justify-center rounded-full bg-violet-100 text-violet-600 dark:bg-violet-500/15 dark:text-violet-400">
						<Layers class="size-4.5" aria-hidden="true" />
					</span>
					<div>
						<div class="text-xs text-muted-foreground">Hệ số chi phí quy mô (S^0.85)</div>
						<div class="mt-0.5 tabular-nums text-lg font-bold">
							{analysis.costs.scaleMultiplier.toFixed(2)}x
						</div>
					</div>
				</div>

				<div class="flex items-start gap-3 p-4">
					<span class="flex size-9 shrink-0 items-center justify-center rounded-full bg-rose-100 text-rose-600 dark:bg-rose-500/15 dark:text-rose-400">
						<ShieldAlert class="size-4.5" aria-hidden="true" />
					</span>
					<div>
						<div class="text-xs text-muted-foreground">Biên dao động lợi nhuận (RSS)</div>
						<div class="mt-0.5 tabular-nums text-lg font-bold">
							±{formatVND(analysis.errorPropagation.rssAbsoluteError)}
						</div>
					</div>
				</div>
			</div>
		</CardContent>
	</Card>

	<div class="grid items-start gap-4 lg:grid-cols-2">
		<!-- Nhóm 3: Các yếu tố điều chỉnh (T, Q, S) -->
		<Card class="border shadow-none">
			<CardHeader class="border-b px-5 py-3.5">
				<div class="flex items-center justify-between gap-2">
					<div>
						<CardTitle class="text-sm font-semibold">Các yếu tố điều chỉnh vận hành (T, Q, S)</CardTitle>
						<CardDescription class="text-xs">
							Nhóm Input 3 — Bổ sung linh hoạt theo mức độ chi tiết của mô hình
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
							<Label for="inv-t" class="text-xs font-medium">1. Chu kỳ nhập hàng T (ngày/lần)</Label>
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
						<p class="text-[11px] text-muted-foreground">
							Chu kỳ ngắn giúp giảm tồn kho đệm nhưng làm tăng số lượt đặt hàng/tháng.
						</p>
					</div>

					<div class="space-y-2.5">
						<div class="flex items-center justify-between gap-3">
							<Label for="inv-q" class="text-xs font-medium">2. Số lượng mỗi lần nhập Q (sp/lần)</Label>
							<Input
								id="inv-q"
								type="number"
								inputmode="numeric"
								min="10"
								step="10"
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
						<p class="text-[11px] text-muted-foreground">
							Lô nhập lớn giúp hưởng chiết khấu giá vốn tốt hơn nhưng tăng chi phí lưu kho.
						</p>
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
							Chi phí cố định kho bãi, điểm bán và quản lý tăng phi tuyến theo quy mô S^0.85.
						</p>
					</div>
				{:else}
					<div class="rounded-lg border border-dashed p-6 text-center text-xs text-muted-foreground">
						Đang chạy ở chế độ tiêu chuẩn (1 lần nhập/tháng, quy mô S = 1.0x). Bật công tắc phía trên
						để mô phỏng chi tiết tác động của chu kỳ T, lô nhập Q và quy mô S.
					</div>
				{/if}
			</CardContent>
		</Card>

		<!-- Biên độ sai số dự báo (Sai số truyền lan) -->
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
