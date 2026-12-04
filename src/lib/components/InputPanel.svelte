<script lang="ts">
	import { Alert, AlertDescription } from '#lib/components/ui/alert/index.js';
	import { Badge } from '#lib/components/ui/badge/index.js';
	import { Button } from '#lib/components/ui/button/index.js';
	import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '#lib/components/ui/card/index.js';
	import { Input } from '#lib/components/ui/input/index.js';
	import { Label } from '#lib/components/ui/label/index.js';
	import { Separator } from '#lib/components/ui/separator/index.js';
	import { Switch } from '#lib/components/ui/switch/index.js';
	import { Tabs, TabsContent, TabsList, TabsTrigger } from '#lib/components/ui/tabs/index.js';
	import {
		formatPercent,
		formatQuantity,
		type FinancialAnalysisResult,
		type FinancialScenarioInput
	} from '#lib/finance';
	import { Plus, Trash2 } from '@lucide/svelte';

	interface Props {
		scenario: FinancialScenarioInput;
		analysis: FinancialAnalysisResult;
	}

	let { scenario = $bindable(), analysis }: Props = $props();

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
</script>

<Card class="h-fit">
	<CardHeader class="pb-3">
		<div class="flex items-start justify-between gap-2">
			<div>
				<CardTitle class="text-base">Thông số đầu vào (3 nhóm)</CardTitle>
				<CardDescription class="text-xs">
					Chỉnh sửa trực tiếp — kết quả cân bằng cập nhật tức thì
				</CardDescription>
			</div>
			<Badge variant="outline" class="shrink-0 text-[11px]">VND / tháng</Badge>
		</div>

		<div class="pt-2">
			<Label for="scenario-name" class="text-xs text-muted-foreground">Tên kịch bản</Label>
			<Input
				id="scenario-name"
				name="scenarioName"
				type="text"
				bind:value={scenario.name}
				class="mt-1 h-8 text-sm"
			/>
		</div>
	</CardHeader>

	<CardContent>
		<Tabs value="revenue" class="w-full">
			<TabsList class="grid w-full grid-cols-3">
				<TabsTrigger value="revenue" class="text-xs">1. Doanh thu</TabsTrigger>
				<TabsTrigger value="costs" class="text-xs">2. Chi phí (A–D)</TabsTrigger>
				<TabsTrigger value="adjustments" class="text-xs">3. Điều chỉnh</TabsTrigger>
			</TabsList>

			<!-- NHÓM 1: SẢN PHẨM VÀ DOANH THU -->
			<TabsContent value="revenue" class="mt-4 space-y-4">
				<div class="space-y-3">
					<div>
						<Label for="product-name" class="text-xs">Tên sản phẩm / nhóm hàng</Label>
						<Input
							id="product-name"
							name="productName"
							type="text"
							bind:value={scenario.product.productName}
							class="mt-1"
						/>
					</div>

					<div class="grid gap-3 sm:grid-cols-2">
						<div>
							<Label for="product-price" class="text-xs">Giá bán dự kiến p (VND)</Label>
							<Input
								id="product-price"
								name="price"
								type="number"
								inputmode="numeric"
								min="1000"
								step="5000"
								bind:value={scenario.product.price}
								class="mt-1"
							/>
						</div>

						<div>
							<Label for="product-qty" class="text-xs">
								Sản lượng x (sp/tháng)
								{#if scenario.product.demandMode === 'fitted'}
									<span class="text-muted-foreground">(tự tính từ D(p))</span>
								{/if}
							</Label>
							<Input
								id="product-qty"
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
								class="mt-1"
							/>
						</div>
					</div>
				</div>

				<Separator />

				<!-- Mô hình hàm cầu x = D(p) -->
				<div class="space-y-3">
					<div class="flex items-center justify-between gap-2">
						<div>
							<Label for="demand-mode-switch" class="text-sm font-medium">
								Ước lượng hàm cầu x = D(p)
							</Label>
							<p class="text-xs text-muted-foreground">
								Dùng Bình phương tối thiểu khớp tác động của giá lên sản lượng bán
							</p>
						</div>
						<Switch
							id="demand-mode-switch"
							checked={scenario.product.demandMode === 'fitted'}
							onCheckedChange={(checked) => {
								scenario.product.demandMode = checked ? 'fitted' : 'fixed';
							}}
						/>
					</div>

					{#if scenario.product.demandMode === 'fitted'}
						<div class="space-y-3 rounded-lg border bg-muted/30 p-3">
							<fieldset class="space-y-1.5">
								<legend class="text-xs font-medium">Dạng hàm hồi quy</legend>
								<div class="grid grid-cols-3 gap-1.5">
									{#each [
										{ id: 'power', label: 'Lũy thừa a·pᵇ' },
										{ id: 'linear', label: 'Tuyến tính' },
										{ id: 'exponential', label: 'Hàm mũ a·eᵇᵖ' }
									] as opt (opt.id)}
										<Button
											type="button"
											size="xs"
											variant={scenario.product.demandModelType === opt.id
												? 'default'
												: 'outline'}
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
							</fieldset>

							<div class="space-y-2">
								<div class="flex items-center justify-between">
									<span class="text-xs font-medium">
										Mốc khảo sát giá (p) → sản lượng (x)
									</span>
									<Button type="button" size="xs" variant="outline" onclick={addDemandSample}>
										<Plus class="size-3" aria-hidden="true" />
										Thêm mốc
									</Button>
								</div>

								<div class="space-y-1.5">
									{#each scenario.product.demandSamples as sample, idx (idx)}
										<div class="grid grid-cols-[1fr_1fr_auto] items-center gap-1.5">
											<Input
												type="number"
												inputmode="numeric"
												aria-label={`Giá bán mẫu ${idx + 1}`}
												min="1000"
												step="5000"
												bind:value={sample.x}
												class="h-8 text-xs"
											/>
											<Input
												type="number"
												inputmode="numeric"
												aria-label={`Sản lượng mẫu ${idx + 1}`}
												min="1"
												step="10"
												bind:value={sample.y}
												class="h-8 text-xs"
											/>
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
										</div>
									{/each}
								</div>
							</div>

							{#if analysis.demandFitError}
								<Alert variant="destructive">
									<AlertDescription class="text-xs">
										{analysis.demandFitError}
									</AlertDescription>
								</Alert>
							{:else if analysis.demandFit}
								<div class="rounded-md border bg-background p-2.5 text-xs">
									<div class="font-mono text-[11px] font-medium">
										{analysis.demandFit.equationLabel}
									</div>
									<div class="mt-1 flex flex-wrap gap-3 text-[11px] text-muted-foreground">
										<span>R² = {formatPercent(analysis.demandFit.rSquared * 100, 2)}</span>
										<span>RMSE = {formatQuantity(analysis.demandFit.rmse)} sp</span>
									</div>
								</div>
							{/if}
						</div>
					{/if}
				</div>
			</TabsContent>

			<!-- NHÓM 2: CHI PHÍ A, B, C, D -->
			<TabsContent value="costs" class="mt-4 space-y-5">
				<!-- A. Nhập hàng & giá vốn -->
				<fieldset class="space-y-3 rounded-lg border p-3">
					<legend class="px-1 text-xs font-semibold">A. Chi phí nhập hàng & giá vốn</legend>

					<div class="grid gap-3 sm:grid-cols-2">
						<div>
							<Label for="cost-unit" class="text-xs">Đơn giá nhập chuẩn (VND/sp)</Label>
							<Input
								id="cost-unit"
								name="unitPurchaseCost"
								type="number"
								inputmode="numeric"
								min="0"
								step="5000"
								disabled={scenario.costA.useTieredWholesale}
								bind:value={scenario.costA.unitPurchaseCost}
								class="mt-1 h-8 text-xs"
							/>
						</div>
						<div>
							<Label for="cost-order" class="text-xs">Phí cố định mỗi lần nhập (VND)</Label>
							<Input
								id="cost-order"
								name="orderProcessingCost"
								type="number"
								inputmode="numeric"
								min="0"
								step="100000"
								bind:value={scenario.costA.orderProcessingCost}
								class="mt-1 h-8 text-xs"
							/>
						</div>
					</div>

					<div class="flex items-center justify-between gap-2 pt-1">
						<div>
							<Label for="tiered-switch" class="text-xs font-medium">
								Nội suy bảng giá chiết khấu nhập sỉ
							</Label>
							<p class="text-[11px] text-muted-foreground">
								Giảm đơn giá theo bậc số lượng nhập (Cubic Spline / Newton / Tuyến tính)
							</p>
						</div>
						<Switch id="tiered-switch" bind:checked={scenario.costA.useTieredWholesale} />
					</div>

					{#if scenario.costA.useTieredWholesale}
						<div class="space-y-2 rounded-md bg-muted/40 p-2.5">
							<div class="grid grid-cols-3 gap-1">
								{#each [
									{ id: 'cubic-spline', label: 'Cubic Spline' },
									{ id: 'piecewise-linear', label: 'Tuyến tính' },
									{ id: 'newton', label: 'Newton' }
								] as m (m.id)}
									<Button
										type="button"
										size="xs"
										variant={scenario.costA.interpolationMethod === m.id
											? 'default'
											: 'outline'}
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

							<div class="flex items-center justify-between pt-1">
								<span class="text-[11px] text-muted-foreground">Mốc SL → Đơn giá (VND)</span>
								<Button type="button" size="xs" variant="outline" onclick={addWholesaleTier}>
									<Plus class="size-3" aria-hidden="true" />
									Thêm bậc
								</Button>
							</div>

							{#each scenario.costA.wholesaleTiers as tier, idx (idx)}
								<div class="grid grid-cols-[1fr_1fr_auto] items-center gap-1.5">
									<Input
										type="number"
										inputmode="numeric"
										aria-label={`Số lượng bậc ${idx + 1}`}
										min="1"
										step="50"
										bind:value={tier.x}
										class="h-7 text-xs"
									/>
									<Input
										type="number"
										inputmode="numeric"
										aria-label={`Đơn giá bậc ${idx + 1}`}
										min="0"
										step="2000"
										bind:value={tier.y}
										class="h-7 text-xs"
									/>
									<Button
										type="button"
										size="icon-xs"
										variant="ghost"
										disabled={scenario.costA.wholesaleTiers.length <= 2}
										aria-label={`Xóa bậc ${idx + 1}`}
										onclick={() => removeWholesaleTier(idx)}
									>
										<Trash2 class="size-3 text-muted-foreground" aria-hidden="true" />
									</Button>
								</div>
							{/each}
						</div>
					{/if}
				</fieldset>

				<!-- B. Logistics & lưu trữ -->
				<fieldset class="grid gap-3 rounded-lg border p-3 sm:grid-cols-2">
					<legend class="px-1 text-xs font-semibold">B. Chi phí logistics & lưu trữ</legend>

					<div>
						<Label for="cost-ship" class="text-xs">Vận chuyển (VND/sp)</Label>
						<Input
							id="cost-ship"
							type="number"
							inputmode="numeric"
							min="0"
							step="1000"
							bind:value={scenario.costB.shippingCostPerUnit}
							class="mt-1 h-8 text-xs"
						/>
					</div>
					<div>
						<Label for="cost-store" class="text-xs">Lưu kho (VND/sp tồn)</Label>
						<Input
							id="cost-store"
							type="number"
							inputmode="numeric"
							min="0"
							step="500"
							bind:value={scenario.costB.storageCostPerUnit}
							class="mt-1 h-8 text-xs"
						/>
					</div>
					<div>
						<Label for="cost-spoil" class="text-xs">Hao hụt / hư hỏng (%)</Label>
						<Input
							id="cost-spoil"
							type="number"
							inputmode="decimal"
							min="0"
							max="50"
							step="0.5"
							bind:value={scenario.costB.spoilageRatePercent}
							class="mt-1 h-8 text-xs"
						/>
					</div>
					<div>
						<Label for="cost-wh" class="text-xs">Kho bãi cố định (VND/tháng)</Label>
						<Input
							id="cost-wh"
							type="number"
							inputmode="numeric"
							min="0"
							step="500000"
							bind:value={scenario.costB.warehouseFixedCost}
							class="mt-1 h-8 text-xs"
						/>
					</div>
				</fieldset>

				<!-- C. Vận hành điểm bán -->
				<fieldset class="grid gap-3 rounded-lg border p-3 sm:grid-cols-2">
					<legend class="px-1 text-xs font-semibold">C. Chi phí vận hành điểm bán</legend>

					<div>
						<Label for="cost-rent" class="text-xs">Mặt bằng (VND/tháng)</Label>
						<Input
							id="cost-rent"
							type="number"
							inputmode="numeric"
							min="0"
							step="1000000"
							bind:value={scenario.costC.rentCost}
							class="mt-1 h-8 text-xs"
						/>
					</div>
					<div>
						<Label for="cost-staff" class="text-xs">Nhân sự (VND/tháng)</Label>
						<Input
							id="cost-staff"
							type="number"
							inputmode="numeric"
							min="0"
							step="1000000"
							bind:value={scenario.costC.staffCost}
							class="mt-1 h-8 text-xs"
						/>
					</div>
					<div>
						<Label for="cost-util" class="text-xs">Điện, nước, POS (VND/tháng)</Label>
						<Input
							id="cost-util"
							type="number"
							inputmode="numeric"
							min="0"
							step="500000"
							bind:value={scenario.costC.utilitiesCost}
							class="mt-1 h-8 text-xs"
						/>
					</div>
					<div>
						<Label for="cost-platform" class="text-xs">Phí sàn / thanh toán (% DT)</Label>
						<Input
							id="cost-platform"
							type="number"
							inputmode="decimal"
							min="0"
							max="50"
							step="0.5"
							bind:value={scenario.costC.platformFeePercent}
							class="mt-1 h-8 text-xs"
						/>
					</div>
				</fieldset>

				<!-- D. Quản lý, tài chính & rủi ro -->
				<fieldset class="grid gap-3 rounded-lg border p-3 sm:grid-cols-2">
					<legend class="px-1 text-xs font-semibold">D. Quản lý, tài chính & rủi ro</legend>

					<div>
						<Label for="cost-mgmt" class="text-xs">Quản lý & marketing (VND)</Label>
						<Input
							id="cost-mgmt"
							type="number"
							inputmode="numeric"
							min="0"
							step="500000"
							bind:value={scenario.costD.managementCost}
							class="mt-1 h-8 text-xs"
						/>
					</div>
					<div>
						<Label for="cost-interest" class="text-xs">Lãi vay / tài chính (VND)</Label>
						<Input
							id="cost-interest"
							type="number"
							inputmode="numeric"
							min="0"
							step="500000"
							bind:value={scenario.costD.financialInterestCost}
							class="mt-1 h-8 text-xs"
						/>
					</div>
					<div>
						<Label for="cost-risk" class="text-xs">Dự phòng rủi ro (% DT)</Label>
						<Input
							id="cost-risk"
							type="number"
							inputmode="decimal"
							min="0"
							max="30"
							step="0.5"
							bind:value={scenario.costD.riskReservePercent}
							class="mt-1 h-8 text-xs"
						/>
					</div>
					<div>
						<Label for="cost-tax" class="text-xs">Thuế doanh thu (% DT)</Label>
						<Input
							id="cost-tax"
							type="number"
							inputmode="decimal"
							min="0"
							max="30"
							step="0.5"
							bind:value={scenario.costD.taxPercent}
							class="mt-1 h-8 text-xs"
						/>
					</div>
				</fieldset>
			</TabsContent>

			<!-- NHÓM 3: CÁC YẾU TỐ ĐIỀU CHỈNH (T, Q, S) & SAI SỐ -->
			<TabsContent value="adjustments" class="mt-4 space-y-4">
				<div class="flex items-center justify-between gap-2 rounded-lg border p-3">
					<div>
						<Label for="adj-switch" class="text-sm font-medium">
							Bật các yếu tố điều chỉnh (T, Q, S)
						</Label>
						<p class="text-xs text-muted-foreground">
							Tùy chọn bổ sung theo độ sâu mô hình, không bắt buộc nhập ngay từ đầu
						</p>
					</div>
					<Switch id="adj-switch" bind:checked={scenario.adjustments.enabled} />
				</div>

				{#if scenario.adjustments.enabled}
					<div class="space-y-3 rounded-lg border bg-muted/20 p-3">
						<div>
							<Label for="adj-t" class="text-xs">1. Chu kỳ nhập hàng T (ngày/lần)</Label>
							<Input
								id="adj-t"
								type="number"
								inputmode="numeric"
								min="1"
								max="90"
								step="1"
								bind:value={scenario.adjustments.importCycleDays}
								class="mt-1 h-8 text-xs"
							/>
							<p class="mt-1 text-[11px] text-muted-foreground">
								Ước tính {analysis.costs.ordersPerMonth.toFixed(1)} lần nhập/tháng
							</p>
						</div>

						<div>
							<Label for="adj-q" class="text-xs">2. Số lượng mỗi lần nhập Q (sp/lần)</Label>
							<Input
								id="adj-q"
								type="number"
								inputmode="numeric"
								min="10"
								step="10"
								bind:value={scenario.adjustments.batchQuantity}
								class="mt-1 h-8 text-xs"
							/>
							<p class="mt-1 text-[11px] text-muted-foreground">
								Tồn kho bình quân ~{formatQuantity(analysis.costs.averageInventory)} sp
							</p>
						</div>

						<div>
							<Label for="adj-s" class="text-xs">
								3. Quy mô hoạt động S (hệ số điểm bán)
							</Label>
							<Input
								id="adj-s"
								type="number"
								inputmode="decimal"
								min="0.25"
								max="10"
								step="0.25"
								bind:value={scenario.adjustments.operationScale}
								class="mt-1 h-8 text-xs"
							/>
							<p class="mt-1 text-[11px] text-muted-foreground">
								Hệ số chi phí cố định theo quy mô S^0.85 = {analysis.costs.scaleMultiplier.toFixed(2)}x
							</p>
						</div>
					</div>
				{/if}

				<Separator />

				<fieldset class="space-y-3 rounded-lg border p-3">
					<legend class="px-1 text-xs font-semibold">Biên độ sai số đầu vào (Sai số truyền lan)</legend>
					<div class="grid gap-3 sm:grid-cols-2">
						<div>
							<Label for="err-p" class="text-xs">Dao động giá bán (±%)</Label>
							<Input
								id="err-p"
								type="number"
								inputmode="decimal"
								min="0"
								max="50"
								step="1"
								bind:value={scenario.uncertainty.pricePercent}
								class="mt-1 h-8 text-xs"
							/>
						</div>
						<div>
							<Label for="err-x" class="text-xs">Dao động sản lượng (±%)</Label>
							<Input
								id="err-x"
								type="number"
								inputmode="decimal"
								min="0"
								max="50"
								step="1"
								bind:value={scenario.uncertainty.quantityPercent}
								class="mt-1 h-8 text-xs"
							/>
						</div>
						<div>
							<Label for="err-a" class="text-xs">Dao động giá nhập (±%)</Label>
							<Input
								id="err-a"
								type="number"
								inputmode="decimal"
								min="0"
								max="50"
								step="1"
								bind:value={scenario.uncertainty.purchaseCostPercent}
								class="mt-1 h-8 text-xs"
							/>
						</div>
						<div>
							<Label for="err-fix" class="text-xs">Dao động chi phí cố định (±%)</Label>
							<Input
								id="err-fix"
								type="number"
								inputmode="decimal"
								min="0"
								max="50"
								step="1"
								bind:value={scenario.uncertainty.fixedCostPercent}
								class="mt-1 h-8 text-xs"
							/>
						</div>
					</div>
				</fieldset>
			</TabsContent>
		</Tabs>
	</CardContent>
</Card>
