<script lang="ts">
	import { Alert, AlertDescription } from '#lib/components/ui/alert/index.js';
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
	import BreakEvenChart from './BreakEvenChart.svelte';
	import {
		formatPercent,
		formatQuantity,
		formatVND,
		type FinancialAnalysisResult,
		type FinancialScenarioInput
	} from '#lib/finance';
	import { Plus, Trash2 } from '@lucide/svelte';

	interface Props {
		scenario: FinancialScenarioInput;
		analysis: FinancialAnalysisResult;
		onApplyOptimalPrice: (optimalPrice: number) => void;
	}

	let { scenario = $bindable(), analysis, onApplyOptimalPrice }: Props = $props();

	function addDemandSample() {
		const last = scenario.product.demandSamples.at(-1);
		const nextPrice = last ? Math.round(last.x * 1.1) : Math.round(scenario.product.price * 1.1);
		const nextQty = last ? Math.max(10, Math.round(last.y * 0.85)) : 200;
		scenario.product.demandSamples = [
			...scenario.product.demandSamples,
			{ x: nextPrice, y: nextQty }
		];
	}

	function removeDemandSample(index: number) {
		if (scenario.product.demandSamples.length <= 2) return;
		scenario.product.demandSamples = scenario.product.demandSamples.filter((_, i) => i !== index);
	}
</script>

<div class="space-y-4">
	<div class="grid items-start gap-4 lg:grid-cols-2">
		<!-- Thông tin sản phẩm & giá bán (Sapo Product Detail Card) -->
		<Card class="border shadow-none">
			<CardHeader class="border-b px-5 py-3.5">
				<CardTitle class="text-sm font-semibold">Thông tin sản phẩm & kịch bản kinh doanh</CardTitle>
				<CardDescription class="text-xs">
					Nhóm Input 1 — Xác định giá bán p và sản lượng tiêu thụ dự kiến x
				</CardDescription>
			</CardHeader>
			<CardContent class="space-y-4 p-5">
				<div class="grid gap-4 sm:grid-cols-2">
					<div>
						<Label for="pos-scenario-name" class="text-xs">Tên kịch bản / chi nhánh</Label>
						<Input
							id="pos-scenario-name"
							name="scenarioName"
							type="text"
							bind:value={scenario.name}
							class="mt-1.5"
						/>
					</div>
					<div>
						<Label for="pos-product-name" class="text-xs">Tên sản phẩm / nhóm hàng</Label>
						<Input
							id="pos-product-name"
							name="productName"
							type="text"
							bind:value={scenario.product.productName}
							class="mt-1.5"
						/>
					</div>
				</div>

				<div class="grid gap-4 sm:grid-cols-2">
					<div>
						<Label for="pos-price" class="text-xs">Giá bán niêm yết p (VND/sp)</Label>
						<Input
							id="pos-price"
							name="price"
							type="number"
							inputmode="numeric"
							min="1000"
							step="5000"
							bind:value={scenario.product.price}
							class="mt-1.5 tabular-nums font-medium"
						/>
					</div>
					<div>
						<Label for="pos-qty" class="text-xs">
							Sản lượng bán x (sp/tháng)
							{#if scenario.product.demandMode === 'fitted'}
								<span class="text-primary">(tự tính từ D(p))</span>
							{/if}
						</Label>
						<Input
							id="pos-qty"
							name="expectedQuantity"
							type="number"
							inputmode="numeric"
							min="1"
							step="10"
							disabled={scenario.product.demandMode === 'fitted'}
							value={scenario.product.demandMode === 'fitted'
								? Math.round(analysis.effectiveQuantity)
								: scenario.product.expectedQuantity}
							oninput={(e) => {
								const v = Number((e.currentTarget as HTMLInputElement).value);
								if (Number.isFinite(v)) scenario.product.expectedQuantity = v;
							}}
							class="mt-1.5 tabular-nums"
						/>
					</div>
				</div>

				<div class="grid grid-cols-3 gap-3 rounded-lg border bg-muted/40 p-3.5 text-xs">
					<div>
						<div class="text-[11px] text-muted-foreground">Doanh thu R</div>
						<div class="mt-0.5 tabular-nums font-semibold">{formatVND(analysis.revenue)}</div>
					</div>
					<div>
						<div class="text-[11px] text-muted-foreground">Giá vốn đơn vị</div>
						<div class="mt-0.5 tabular-nums font-semibold">
							{formatVND(analysis.costs.effectiveUnitPurchaseCost)}
						</div>
					</div>
					<div>
						<div class="text-[11px] text-muted-foreground">Lợi nhuận biên dP/dx</div>
						<div class="mt-0.5 tabular-nums font-semibold text-profit">
							{formatVND(analysis.marginalProfit)}
						</div>
					</div>
				</div>
			</CardContent>
		</Card>

		<!-- Bảng khảo sát hàm cầu x = D(p) -->
		<Card class="border shadow-none">
			<CardHeader class="border-b px-5 py-3.5">
				<div class="flex items-center justify-between gap-2">
					<div>
						<CardTitle class="text-sm font-semibold">Chính sách giá & Hàm cầu x = D(p)</CardTitle>
						<CardDescription class="text-xs">
							Khớp mối quan hệ giữa giá bán và sức mua bằng Bình phương tối thiểu
						</CardDescription>
					</div>
					<Switch
						id="pos-demand-switch"
						aria-label="Bật ước lượng hàm cầu x = D(p)"
						checked={scenario.product.demandMode === 'fitted'}
						onCheckedChange={(checked) => {
							scenario.product.demandMode = checked ? 'fitted' : 'fixed';
						}}
					/>
				</div>
			</CardHeader>

			<CardContent class="space-y-4 p-5">
				{#if scenario.product.demandMode === 'fitted'}
					<div class="flex flex-wrap items-center justify-between gap-2">
						<div class="flex flex-wrap gap-1.5">
							{#each [
								{ id: 'power', label: 'Hàm lũy thừa a·pᵇ' },
								{ id: 'linear', label: 'Tuyến tính' },
								{ id: 'exponential', label: 'Hàm mũ a·eᵇᵖ' }
							] as opt (opt.id)}
								<Button
									type="button"
									size="xs"
									variant={scenario.product.demandModelType === opt.id ? 'default' : 'outline'}
									onclick={() => {
										scenario.product.demandModelType = opt.id as
											| 'power'
											| 'linear'
											| 'exponential';
									}}
								>
									{opt.label}
								</Button>
							{/each}
						</div>

						<Button type="button" size="xs" variant="outline" onclick={addDemandSample}>
							<Plus class="size-3.5" aria-hidden="true" />
							Thêm mốc khảo sát
						</Button>
					</div>

					<div class="overflow-x-auto rounded-lg border">
						<Table>
							<TableHeader class="bg-muted/70">
								<TableRow>
									<TableHead class="w-9 px-2 text-xs">#</TableHead>
									<TableHead class="px-2 text-xs">Giá bán p (VND)</TableHead>
									<TableHead class="px-2 text-xs">Sản lượng x (sp)</TableHead>
									<TableHead class="w-10 px-2 text-right text-xs"></TableHead>
								</TableRow>
							</TableHeader>
							<TableBody>
								{#each scenario.product.demandSamples as sample, idx (idx)}
									<TableRow>
										<TableCell class="px-2 text-xs text-muted-foreground">{idx + 1}</TableCell>
										<TableCell class="px-2">
											<Input
												type="number"
												inputmode="numeric"
												aria-label={`Giá bán mẫu ${idx + 1}`}
												min="1000"
												step="5000"
												bind:value={sample.x}
												class="h-8 min-w-24 tabular-nums text-xs"
											/>
										</TableCell>
										<TableCell class="px-2">
											<Input
												type="number"
												inputmode="numeric"
												aria-label={`Sản lượng mẫu ${idx + 1}`}
												min="1"
												step="10"
												bind:value={sample.y}
												class="h-8 min-w-20 tabular-nums text-xs"
											/>
										</TableCell>
										<TableCell class="px-2 text-right">
											<Button
												type="button"
												size="icon-xs"
												variant="ghost"
												disabled={scenario.product.demandSamples.length <= 2}
												aria-label={`Xóa mốc ${idx + 1}`}
												onclick={() => removeDemandSample(idx)}
											>
												<Trash2 class="size-3.5 text-muted-foreground" aria-hidden="true" />
											</Button>
										</TableCell>
									</TableRow>
								{/each}
							</TableBody>
						</Table>
					</div>

					{#if analysis.demandFitError}
						<Alert variant="destructive">
							<AlertDescription class="text-xs">{analysis.demandFitError}</AlertDescription>
						</Alert>
					{:else if analysis.demandFit}
						<div class="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-sky-200 bg-sky-50/70 p-3 text-xs dark:border-sky-500/30 dark:bg-sky-500/10">
							<div>
								<div class="text-[11px] font-medium text-muted-foreground">Phương trình hàm cầu đã khớp</div>
								<div class="mt-0.5 font-mono font-semibold text-foreground">
									{analysis.demandFit.equationLabel}
								</div>
							</div>
							<div class="flex items-center gap-2">
								<Badge variant="secondary">
									R² = {formatPercent(analysis.demandFit.rSquared * 100, 2)}
								</Badge>
								<Badge variant="outline">
									RMSE = {formatQuantity(analysis.demandFit.rmse)} sp
								</Badge>
							</div>
						</div>
					{/if}
				{:else}
					<div class="rounded-lg border border-dashed p-6 text-center text-xs text-muted-foreground">
						Đang sử dụng sản lượng cố định ({formatQuantity(scenario.product.expectedQuantity)} sp/tháng).
						Bật công tắc phía trên để ước lượng phản ứng thị trường theo giá bán p.
					</div>
				{/if}
			</CardContent>
		</Card>
	</div>

	{#if scenario.product.demandMode === 'fitted'}
		<BreakEvenChart {scenario} {analysis} mode="price" {onApplyOptimalPrice} />
	{/if}
</div>
