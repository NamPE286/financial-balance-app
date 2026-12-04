<script lang="ts">
	import { Badge } from '#lib/components/ui/badge/index.js';
	import { Button } from '#lib/components/ui/button/index.js';
	import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '#lib/components/ui/card/index.js';
	import { Input } from '#lib/components/ui/input/index.js';
	import { Label } from '#lib/components/ui/label/index.js';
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
		formatPercent,
		formatVND,
		type FinancialAnalysisResult,
		type FinancialScenarioInput
	} from '#lib/finance';
	import { Plus, Trash2 } from '@lucide/svelte';

	interface Props {
		scenario: FinancialScenarioInput;
		analysis: FinancialAnalysisResult;
	}

	let { scenario = $bindable(), analysis }: Props = $props();

	function addWholesaleTier() {
		const last = scenario.costA.wholesaleTiers.at(-1);
		const nextQty = last ? Math.round(last.x * 1.5) : 500;
		const nextCost = last
			? Math.max(1000, Math.round(last.y * 0.94))
			: Math.round(scenario.costA.unitPurchaseCost * 0.9);
		scenario.costA.wholesaleTiers = [
			...scenario.costA.wholesaleTiers,
			{ x: nextQty, y: nextCost }
		];
	}

	function removeWholesaleTier(index: number) {
		if (scenario.costA.wholesaleTiers.length <= 2) return;
		scenario.costA.wholesaleTiers = scenario.costA.wholesaleTiers.filter((_, i) => i !== index);
	}

	let ledgerCards = $derived([
		{ key: 'A', title: 'A. Nhập hàng & giá vốn', amount: analysis.costs.groupA, share: analysis.costs.shares.groupA, dot: 'bg-[var(--chart-3)]' },
		{ key: 'B', title: 'B. Logistics & lưu trữ', amount: analysis.costs.groupB, share: analysis.costs.shares.groupB, dot: 'bg-[var(--chart-4)]' },
		{ key: 'C', title: 'C. Vận hành điểm bán', amount: analysis.costs.groupC, share: analysis.costs.shares.groupC, dot: 'bg-[var(--chart-2)]' },
		{ key: 'D', title: 'D. Quản lý & rủi ro', amount: analysis.costs.groupD, share: analysis.costs.shares.groupD, dot: 'bg-[var(--chart-5)]' }
	]);
</script>

<div class="space-y-4">
	<!-- Thanh tóm tắt Sổ chi phí (Sapo Cashbook Summary Strip) -->
	<Card class="border shadow-none">
		<CardContent class="p-0">
			<div class="grid divide-y sm:grid-cols-2 sm:divide-y-0 xl:grid-cols-4 xl:divide-x">
				{#each ledgerCards as item (item.key)}
					<div class="p-4">
						<div class="flex items-center justify-between gap-2 text-xs text-muted-foreground">
							<span class="flex items-center gap-1.5 font-medium">
								<span class={`size-2 rounded-full ${item.dot}`}></span>
								{item.title}
							</span>
							<Badge variant="outline" class="tabular-nums text-[10px]">
								{formatPercent(item.share)}
							</Badge>
						</div>
						<div class="mt-1.5 tabular-nums text-lg font-bold text-foreground">
							{formatVND(item.amount)}
						</div>
					</div>
				{/each}
			</div>
		</CardContent>
	</Card>

	<!-- 4 Phiếu nhập chi phí A, B, C, D -->
	<div class="grid items-start gap-4 lg:grid-cols-2">
		<!-- A. Nhập hàng & giá vốn -->
		<Card class="border shadow-none">
			<CardHeader class="border-b px-5 py-3.5">
				<div class="flex items-center justify-between gap-2">
					<div>
						<CardTitle class="text-sm font-semibold">A. Chi phí nhập hàng & giá vốn</CardTitle>
						<CardDescription class="text-xs">
							Đơn giá hiệu dụng hiện tại: {formatVND(analysis.costs.effectiveUnitPurchaseCost)}/sp
						</CardDescription>
					</div>
					<Badge variant="secondary" class="tabular-nums">{formatVND(analysis.costs.groupA)}</Badge>
				</div>
			</CardHeader>
			<CardContent class="space-y-4 p-5">
				<div class="grid gap-4 sm:grid-cols-2">
					<div>
						<Label for="ledger-unit" class="text-xs">Đơn giá nhập chuẩn (VND/sp)</Label>
						<Input
							id="ledger-unit"
							type="number"
							inputmode="numeric"
							min="0"
							step="5000"
							disabled={scenario.costA.useTieredWholesale}
							bind:value={scenario.costA.unitPurchaseCost}
							class="mt-1.5 tabular-nums"
						/>
					</div>
					<div>
						<Label for="ledger-order" class="text-xs">Phí cố định mỗi lần nhập (VND)</Label>
						<Input
							id="ledger-order"
							type="number"
							inputmode="numeric"
							min="0"
							step="100000"
							bind:value={scenario.costA.orderProcessingCost}
							class="mt-1.5 tabular-nums"
						/>
					</div>
				</div>

				<div class="flex items-center justify-between gap-2 rounded-lg border bg-muted/30 p-3">
					<div>
						<Label for="ledger-tiered" class="text-xs font-semibold">
							Áp dụng bảng chiết khấu nhập sỉ (Nội suy)
						</Label>
						<p class="text-[11px] text-muted-foreground">
							Tự động nội suy đơn giá nhập theo bậc số lượng (Cubic Spline / Tuyến tính / Newton)
						</p>
					</div>
					<Switch id="ledger-tiered" bind:checked={scenario.costA.useTieredWholesale} />
				</div>

				{#if scenario.costA.useTieredWholesale}
					<div class="space-y-3">
						<div class="flex flex-wrap items-center justify-between gap-2">
							<div class="flex gap-1.5">
								{#each [
									{ id: 'cubic-spline', label: 'Cubic Spline' },
									{ id: 'piecewise-linear', label: 'Tuyến tính' },
									{ id: 'newton', label: 'Newton' }
								] as m (m.id)}
									<Button
										type="button"
										size="xs"
										variant={scenario.costA.interpolationMethod === m.id ? 'default' : 'outline'}
										onclick={() => {
											scenario.costA.interpolationMethod = m.id as
												| 'cubic-spline'
												| 'piecewise-linear'
												| 'newton';
										}}
									>
										{m.label}
									</Button>
								{/each}
							</div>

							<Button type="button" size="xs" variant="outline" onclick={addWholesaleTier}>
								<Plus class="size-3.5" aria-hidden="true" />
								Thêm bậc giá
							</Button>
						</div>

						<div class="overflow-hidden rounded-lg border">
							<Table>
								<TableHeader class="bg-muted/70">
									<TableRow>
										<TableHead class="text-xs">Mốc số lượng (sp)</TableHead>
										<TableHead class="text-xs">Đơn giá nhập (VND/sp)</TableHead>
										<TableHead class="w-12 text-right"></TableHead>
									</TableRow>
								</TableHeader>
								<TableBody>
									{#each scenario.costA.wholesaleTiers as tier, idx (idx)}
										<TableRow>
											<TableCell>
												<Input
													type="number"
													inputmode="numeric"
													aria-label={`Số lượng bậc ${idx + 1}`}
													min="1"
													step="50"
													bind:value={tier.x}
													class="h-8 tabular-nums text-xs"
												/>
											</TableCell>
											<TableCell>
												<Input
													type="number"
													inputmode="numeric"
													aria-label={`Đơn giá bậc ${idx + 1}`}
													min="0"
													step="2000"
													bind:value={tier.y}
													class="h-8 tabular-nums text-xs"
												/>
											</TableCell>
											<TableCell class="text-right">
												<Button
													type="button"
													size="icon-xs"
													variant="ghost"
													disabled={scenario.costA.wholesaleTiers.length <= 2}
													aria-label={`Xóa bậc ${idx + 1}`}
													onclick={() => removeWholesaleTier(idx)}
												>
													<Trash2 class="size-3.5 text-muted-foreground" aria-hidden="true" />
												</Button>
											</TableCell>
										</TableRow>
									{/each}
								</TableBody>
							</Table>
						</div>
					</div>
				{/if}
			</CardContent>
		</Card>

		<!-- B. Logistics & lưu trữ -->
		<Card class="border shadow-none">
			<CardHeader class="border-b px-5 py-3.5">
				<div class="flex items-center justify-between gap-2">
					<div>
						<CardTitle class="text-sm font-semibold">B. Chi phí logistics & lưu trữ</CardTitle>
						<CardDescription class="text-xs">
							Vận chuyển giao nhận, lưu kho theo tồn bình quân và hao hụt hàng hóa
						</CardDescription>
					</div>
					<Badge variant="secondary" class="tabular-nums">{formatVND(analysis.costs.groupB)}</Badge>
				</div>
			</CardHeader>
			<CardContent class="grid gap-4 p-5 sm:grid-cols-2">
				<div>
					<Label for="ledger-ship" class="text-xs">Phí vận chuyển / đóng gói (VND/sp)</Label>
					<Input
						id="ledger-ship"
						type="number"
						inputmode="numeric"
						min="0"
						step="1000"
						bind:value={scenario.costB.shippingCostPerUnit}
						class="mt-1.5 tabular-nums"
					/>
				</div>
				<div>
					<Label for="ledger-store" class="text-xs">Phí lưu kho (VND/sp tồn bình quân)</Label>
					<Input
						id="ledger-store"
						type="number"
						inputmode="numeric"
						min="0"
						step="500"
						bind:value={scenario.costB.storageCostPerUnit}
						class="mt-1.5 tabular-nums"
					/>
				</div>
				<div>
					<Label for="ledger-spoil" class="text-xs">Tỷ lệ hao hụt / hư hỏng (%)</Label>
					<Input
						id="ledger-spoil"
						type="number"
						inputmode="decimal"
						min="0"
						max="50"
						step="0.5"
						bind:value={scenario.costB.spoilageRatePercent}
						class="mt-1.5 tabular-nums"
					/>
				</div>
				<div>
					<Label for="ledger-wh" class="text-xs">Thuê kho bãi cố định (VND/tháng)</Label>
					<Input
						id="ledger-wh"
						type="number"
						inputmode="numeric"
						min="0"
						step="500000"
						bind:value={scenario.costB.warehouseFixedCost}
						class="mt-1.5 tabular-nums"
					/>
				</div>
			</CardContent>
		</Card>

		<!-- C. Vận hành điểm bán -->
		<Card class="border shadow-none">
			<CardHeader class="border-b px-5 py-3.5">
				<div class="flex items-center justify-between gap-2">
					<div>
						<CardTitle class="text-sm font-semibold">C. Chi phí vận hành điểm bán</CardTitle>
						<CardDescription class="text-xs">
							Mặt bằng cửa hàng, nhân sự bán hàng, điện nước POS và phí sàn TMĐT
						</CardDescription>
					</div>
					<Badge variant="secondary" class="tabular-nums">{formatVND(analysis.costs.groupC)}</Badge>
				</div>
			</CardHeader>
			<CardContent class="grid gap-4 p-5 sm:grid-cols-2">
				<div>
					<Label for="ledger-rent" class="text-xs">Thuê mặt bằng (VND/tháng)</Label>
					<Input
						id="ledger-rent"
						type="number"
						inputmode="numeric"
						min="0"
						step="1000000"
						bind:value={scenario.costC.rentCost}
						class="mt-1.5 tabular-nums"
					/>
				</div>
				<div>
					<Label for="ledger-staff" class="text-xs">Quỹ lương nhân sự (VND/tháng)</Label>
					<Input
						id="ledger-staff"
						type="number"
						inputmode="numeric"
						min="0"
						step="1000000"
						bind:value={scenario.costC.staffCost}
						class="mt-1.5 tabular-nums"
					/>
				</div>
				<div>
					<Label for="ledger-util" class="text-xs">Điện, nước, phần mềm POS (VND)</Label>
					<Input
						id="ledger-util"
						type="number"
						inputmode="numeric"
						min="0"
						step="500000"
						bind:value={scenario.costC.utilitiesCost}
						class="mt-1.5 tabular-nums"
					/>
				</div>
				<div>
					<Label for="ledger-platform" class="text-xs">Phí sàn / thanh toán (% doanh thu)</Label>
					<Input
						id="ledger-platform"
						type="number"
						inputmode="decimal"
						min="0"
						max="50"
						step="0.5"
						bind:value={scenario.costC.platformFeePercent}
						class="mt-1.5 tabular-nums"
					/>
				</div>
			</CardContent>
		</Card>

		<!-- D. Quản lý, tài chính & rủi ro -->
		<Card class="border shadow-none">
			<CardHeader class="border-b px-5 py-3.5">
				<div class="flex items-center justify-between gap-2">
					<div>
						<CardTitle class="text-sm font-semibold">D. Quản lý, tài chính & rủi ro</CardTitle>
						<CardDescription class="text-xs">
							Marketing, quản trị chung, lãi vay vốn lưu động, dự phòng hoàn đơn & thuế
						</CardDescription>
					</div>
					<Badge variant="secondary" class="tabular-nums">{formatVND(analysis.costs.groupD)}</Badge>
				</div>
			</CardHeader>
			<CardContent class="grid gap-4 p-5 sm:grid-cols-2">
				<div>
					<Label for="ledger-mgmt" class="text-xs">Quản lý & marketing (VND/tháng)</Label>
					<Input
						id="ledger-mgmt"
						type="number"
						inputmode="numeric"
						min="0"
						step="500000"
						bind:value={scenario.costD.managementCost}
						class="mt-1.5 tabular-nums"
					/>
				</div>
				<div>
					<Label for="ledger-interest" class="text-xs">Lãi vay / chi phí vốn (VND/tháng)</Label>
					<Input
						id="ledger-interest"
						type="number"
						inputmode="numeric"
						min="0"
						step="500000"
						bind:value={scenario.costD.financialInterestCost}
						class="mt-1.5 tabular-nums"
					/>
				</div>
				<div>
					<Label for="ledger-risk" class="text-xs">Dự phòng rủi ro / hoàn hàng (% DT)</Label>
					<Input
						id="ledger-risk"
						type="number"
						inputmode="decimal"
						min="0"
						max="30"
						step="0.5"
						bind:value={scenario.costD.riskReservePercent}
						class="mt-1.5 tabular-nums"
					/>
				</div>
				<div>
					<Label for="ledger-tax" class="text-xs">Thuế doanh thu (% DT)</Label>
					<Input
						id="ledger-tax"
						type="number"
						inputmode="decimal"
						min="0"
						max="30"
						step="0.5"
						bind:value={scenario.costD.taxPercent}
						class="mt-1.5 tabular-nums"
					/>
				</div>
			</CardContent>
		</Card>
	</div>
</div>
