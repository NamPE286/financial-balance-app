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
	import { Tabs, TabsContent, TabsList, TabsTrigger } from '#lib/components/ui/tabs/index.js';
	import BreakEvenChart from './BreakEvenChart.svelte';
	import {
		COST_BASIS_LABELS,
		COST_GROUP_LABELS,
		createCostLedgerItem,
		createImportBatch,
		formatPercent,
		formatQuantity,
		formatScientific,
		formatVND,
		type CostBasisType,
		type CostGroupCode,
		type FinancialAnalysisResult,
		type FinancialScenarioInput
	} from '#lib/finance';
	import {
		AlertTriangle,
		ArrowLeft,
		Calculator,
		Package,
		Plus,
		ReceiptText,
		Trash2,
		TrendingDown,
		TrendingUp,
		Truck,
		X
	} from '@lucide/svelte';

	interface Props {
		scenario: FinancialScenarioInput;
		analysis: FinancialAnalysisResult;
		onBackToProducts: () => void;
		onApplyOptimalPrice: (optimalPrice: number) => void;
	}

	let {
		scenario = $bindable(),
		analysis,
		onBackToProducts,
		onApplyOptimalPrice
	}: Props = $props();

	let showAddBatchForm = $state(false);
	let showAddCostForm = $state(false);

	// Form thêm lượt nhập hàng cho sản phẩm này
	let batchDate = $state(new Date().toISOString().slice(0, 10));
	let batchQty = $state(100);
	let batchUnitCost = $state(130_000);
	let batchShippingFee = $state(250_000);
	let batchNote = $state('');

	// Form thêm chi phí riêng cho sản phẩm này
	let costName = $state('');
	let costGroup: CostGroupCode = $state('B');
	let costBasis: CostBasisType = $state('per_unit');
	let costAmount = $state(10_000);
	let costNote = $state('');

	const basisKeys = Object.keys(COST_BASIS_LABELS) as CostBasisType[];

	let product = $derived(
		scenario.products.find((p) => p.id === scenario.selectedProductId) ?? scenario.products[0] ?? null
	);

	let productEval = $derived(
		product ? (analysis.productResults.find((r) => r.id === product.id) ?? null) : null
	);

	let productCostItems = $derived(
		product ? scenario.costItems.filter((c) => c.productId === product.id) : []
	);

	let evaluatedCostById = $derived(
		new Map(analysis.costs.evaluatedItems.map((e) => [e.id, e]))
	);

	function isPercentBasis(basis: CostBasisType): boolean {
		return basis === 'percent_revenue' || basis === 'percent_cogs';
	}

	function toggleAddBatch() {
		if (!showAddBatchForm && product) {
			batchUnitCost = product.unitCost;
		}
		showAddBatchForm = !showAddBatchForm;
	}

	function handleCreateBatch(event: SubmitEvent) {
		event.preventDefault();
		if (!product) return;
		const totalBatches = scenario.products.reduce((s, p) => s + p.importBatches.length, 0);
		const created = createImportBatch(totalBatches, {
			date: batchDate,
			quantity: Number(batchQty) || 1,
			unitCost: Number(batchUnitCost) || 0,
			shippingFee: Number(batchShippingFee) || 0,
			note: batchNote
		});
		product.importBatches = [...product.importBatches, created];
		batchNote = '';
		showAddBatchForm = false;
	}

	function handleDeleteBatch(batchId: string) {
		if (!product) return;
		product.importBatches = product.importBatches.filter((b) => b.id !== batchId);
	}

	function handleCreateProductCost(event: SubmitEvent) {
		event.preventDefault();
		if (!product) return;
		const created = createCostLedgerItem(scenario.costItems.length, {
			name: costName,
			group: costGroup,
			basis: costBasis,
			amount: Number(costAmount) || 0,
			scaleWithOperation: costBasis === 'fixed',
			productId: product.id,
			note: costNote
		});
		scenario.costItems = [created, ...scenario.costItems];
		costName = '';
		costNote = '';
		showAddCostForm = false;
	}

	function handleDeleteCost(costId: string) {
		scenario.costItems = scenario.costItems.filter((c) => c.id !== costId);
	}

	function addDemandSample() {
		if (!product) return;
		const last = product.demandSamples.at(-1);
		const nextPrice = last ? Math.round(last.x * 1.1) : Math.round(product.price * 1.1);
		const nextQty = last ? Math.max(10, Math.round(last.y * 0.85)) : 100;
		product.demandSamples = [...product.demandSamples, { x: nextPrice, y: nextQty }];
	}

	function removeDemandSample(index: number) {
		if (!product || product.demandSamples.length <= 2) return;
		product.demandSamples = product.demandSamples.filter((_, i) => i !== index);
	}

	function addWholesaleTier() {
		if (!product) return;
		const last = product.wholesaleTiers.at(-1);
		const nextQty = last ? Math.round(last.x * 1.5) : 300;
		const nextCost = last
			? Math.max(1000, Math.round(last.y * 0.94))
			: Math.round(product.unitCost * 0.92);
		product.wholesaleTiers = [...product.wholesaleTiers, { x: nextQty, y: nextCost }];
	}

	function removeWholesaleTier(index: number) {
		if (!product || product.wholesaleTiers.length <= 2) return;
		product.wholesaleTiers = product.wholesaleTiers.filter((_, i) => i !== index);
	}
</script>

{#if !product || !productEval}
	<Card class="border shadow-none">
		<CardContent class="flex flex-col items-center gap-3 py-12 text-center">
			<Package class="size-8 text-muted-foreground" aria-hidden="true" />
			<div class="space-y-1">
				<h2 class="text-sm font-semibold">Chưa có sản phẩm nào để xem chi tiết</h2>
				<p class="text-xs text-muted-foreground">
					Hãy thêm sản phẩm mới ở Danh sách sản phẩm hoặc nạp bộ dữ liệu mẫu (Prefill).
				</p>
			</div>
			<Button type="button" size="sm" onclick={onBackToProducts}>
				<ArrowLeft class="size-3.5" aria-hidden="true" />
				Đi tới Danh sách sản phẩm
			</Button>
		</CardContent>
	</Card>
{:else}
	<div class="space-y-4">
		<!-- Thanh điều hướng & chọn sản phẩm đang xem -->
		<Card class="border shadow-none">
			<CardContent class="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5">
				<div class="flex flex-wrap items-center gap-3">
					<Button type="button" size="xs" variant="outline" onclick={onBackToProducts}>
						<ArrowLeft class="size-3.5" aria-hidden="true" />
						Danh sách SP
					</Button>

					<div class="flex items-center gap-2">
						<Label for="detail-product-switcher" class="text-xs text-muted-foreground">
							Sản phẩm:
						</Label>
						<select
							id="detail-product-switcher"
							bind:value={scenario.selectedProductId}
							class="h-8 rounded-md border border-input bg-card px-2.5 text-xs font-semibold text-foreground"
						>
							{#each scenario.products as p (p.id)}
								<option value={p.id}>{p.sku} — {p.name}</option>
							{/each}
						</select>
					</div>
				</div>

				<div class="flex items-center gap-2">
					<Badge variant={product.active ? 'secondary' : 'outline'}>
						{product.active ? 'Đang kinh doanh' : 'Tạm ngừng'}
					</Badge>
					<Badge variant="outline" class="font-mono text-[11px]">{product.sku}</Badge>
				</div>
			</CardContent>
		</Card>

		<!-- 4 Tab quản lý chuyên sâu cho sản phẩm -->
		<Tabs value="info" class="w-full">
			<TabsList class="flex h-auto w-full flex-wrap justify-start gap-1 rounded-lg border bg-card p-1">
				<TabsTrigger value="info" class="text-xs">1. Thông tin & Số liệu</TabsTrigger>
				<TabsTrigger value="inventory" class="text-xs">
					2. Kho & Nhập kho ({product.importBatches.length})
				</TabsTrigger>
				<TabsTrigger value="costs" class="text-xs">
					3. Chi phí sản phẩm ({productCostItems.length})
				</TabsTrigger>
				<TabsTrigger value="analysis" class="gap-1.5 text-xs">
					<Calculator class="size-3.5" aria-hidden="true" />
					4. Phân tích (Phương pháp tính)
				</TabsTrigger>
			</TabsList>

			<!-- TAB 1: THÔNG TIN & SỐ LIỆU SẢN PHẨM -->
			<TabsContent value="info" class="mt-4 space-y-4">
				<!-- 4 chỉ số tài chính của riêng sản phẩm -->
				<Card class="border shadow-none">
					<CardContent class="p-0">
						<div class="grid divide-y sm:grid-cols-2 sm:divide-y-0 xl:grid-cols-4 xl:divide-x">
							<div class="p-4">
								<div class="text-xs text-muted-foreground">Doanh thu dự kiến (Rᵢ)</div>
								<div class="mt-1 tabular-nums text-lg font-bold text-primary">
									{formatVND(productEval.revenue)}
								</div>
								<div class="text-[11px] text-muted-foreground">
									Chiếm {formatPercent(productEval.revenueSharePercent)} tổng DT cửa hàng
								</div>
							</div>
							<div class="p-4">
								<div class="text-xs text-muted-foreground">Giá vốn hàng bán (COGS)</div>
								<div class="mt-1 tabular-nums text-lg font-bold">
									{formatVND(productEval.cogs)}
								</div>
								<div class="text-[11px] text-muted-foreground">
									Đơn giá vốn hiệu dụng: {formatVND(productEval.effectiveUnitCost)}/sp
								</div>
							</div>
							<div class="p-4">
								<div class="text-xs text-muted-foreground">Chi phí trực tiếp của SP</div>
								<div class="mt-1 tabular-nums text-lg font-bold">
									{formatVND(productEval.directExpenses)}
								</div>
								<div class="text-[11px] text-muted-foreground">
									Gồm phí VC lô nhập + {productCostItems.length} phiếu chi riêng
								</div>
							</div>
							<div class="p-4">
								<div class="text-xs text-muted-foreground">Đóng góp ròng · Hòa vốn xᵢ*</div>
								<div
									class={`mt-1 tabular-nums text-lg font-bold ${
										productEval.netContribution >= 0 ? 'text-profit' : 'text-loss'
									}`}
								>
									{formatVND(productEval.netContribution)}
								</div>
								<div class="text-[11px] text-muted-foreground">
									Biên lãi gộp {formatPercent(productEval.grossMarginPercent)} · xᵢ* =
									{productEval.breakEvenQuantity !== null
										? `${formatQuantity(Math.ceil(productEval.breakEvenQuantity))} sp`
										: '—'}
								</div>
							</div>
						</div>
					</CardContent>
				</Card>

				<!-- Biểu mẫu chỉnh sửa thông tin cơ bản sản phẩm -->
				<Card class="border shadow-none">
					<CardHeader class="border-b px-5 py-3.5">
						<div class="flex items-center justify-between gap-2">
							<div>
								<CardTitle class="text-sm font-semibold">Thông tin cơ bản & Chính sách bán</CardTitle>
								<CardDescription class="text-xs">
									Mọi thay đổi đồng bộ ngay với Danh sách sản phẩm và trang Báo cáo
								</CardDescription>
							</div>
							<div class="flex items-center gap-2 text-xs">
								<Label for="detail-active">Đang kinh doanh</Label>
								<Switch id="detail-active" bind:checked={product.active} />
							</div>
						</div>
					</CardHeader>
					<CardContent class="grid gap-4 p-5 sm:grid-cols-2 lg:grid-cols-3">
						<div>
							<Label for="detail-sku" class="text-xs">Mã SKU</Label>
							<Input id="detail-sku" type="text" bind:value={product.sku} class="mt-1.5 font-mono text-xs" />
						</div>
						<div>
							<Label for="detail-name" class="text-xs">Tên sản phẩm</Label>
							<Input id="detail-name" type="text" bind:value={product.name} class="mt-1.5 text-xs" />
						</div>
						<div>
							<Label for="detail-cat" class="text-xs">Loại sản phẩm</Label>
							<Input id="detail-cat" type="text" bind:value={product.category} class="mt-1.5 text-xs" />
						</div>
						<div>
							<Label for="detail-price" class="text-xs">Giá bán pᵢ (VND/sp)</Label>
							<Input
								id="detail-price"
								type="number"
								inputmode="numeric"
								min="0"
								step="any"
								bind:value={product.price}
								class="mt-1.5 tabular-nums text-xs font-semibold"
							/>
						</div>
						<div>
							<Label for="detail-cost" class="text-xs">Giá vốn chuẩn / tồn đầu (VND/sp)</Label>
							<Input
								id="detail-cost"
								type="number"
								inputmode="numeric"
								min="0"
								step="any"
								bind:value={product.unitCost}
								class="mt-1.5 tabular-nums text-xs"
							/>
						</div>
						<div>
							<Label for="detail-qty" class="text-xs">
								Sản lượng bán dự kiến xᵢ (sp/tháng)
								{#if product.demandMode === 'fitted'}
									<span class="text-primary">(đang tính từ D(p))</span>
								{/if}
							</Label>
							<Input
								id="detail-qty"
								type="number"
								inputmode="numeric"
								min="0"
								step="1"
								disabled={product.demandMode === 'fitted'}
								value={product.demandMode === 'fitted'
									? Math.round(productEval.effectiveQuantity)
									: product.expectedQuantity}
								oninput={(e) => {
									const v = Number((e.currentTarget as HTMLInputElement).value);
									if (Number.isFinite(v) && product) product.expectedQuantity = v;
								}}
								class="mt-1.5 tabular-nums text-xs"
							/>
						</div>
					</CardContent>
				</Card>
			</TabsContent>

			<!-- TAB 2: KHO & NHẬP KHO CỦA SẢN PHẨM -->
			<TabsContent value="inventory" class="mt-4 space-y-4">
				<Card class="border shadow-none">
					<CardHeader class="border-b px-5 py-3.5">
						<div class="flex flex-wrap items-center justify-between gap-2">
							<div class="flex items-center gap-2">
								<Truck class="size-4 text-primary" aria-hidden="true" />
								<div>
									<CardTitle class="text-sm font-semibold">
										Tồn kho & Các lượt nhập hàng · {product.name}
									</CardTitle>
									<CardDescription class="text-xs">
										Quản lý tồn đầu kỳ và từng phiếu nhập lô để tính giá vốn bình quân gia quyền & dự báo tồn kho
									</CardDescription>
								</div>
							</div>

							<Button type="button" size="sm" onclick={toggleAddBatch}>
								{#if showAddBatchForm}
									<X class="size-3.5" aria-hidden="true" />
									Đóng biểu mẫu
								{:else}
									<Plus class="size-3.5" aria-hidden="true" />
									Thêm lượt nhập kho
								{/if}
							</Button>
						</div>
					</CardHeader>

					<CardContent class="space-y-4 p-5">
						<div class="grid gap-3 rounded-lg border bg-muted/35 p-3.5 text-xs sm:grid-cols-2 lg:grid-cols-5">
							<div>
								<Label for="detail-opening-stock" class="text-[11px] text-muted-foreground">
									Tồn đầu kỳ I₀ (sp)
								</Label>
								<Input
									id="detail-opening-stock"
									type="number"
									inputmode="numeric"
									min="0"
									step="1"
									bind:value={product.stockQuantity}
									class="mt-1 h-8 bg-card tabular-nums text-xs font-semibold"
								/>
							</div>
							<div>
								<div class="text-[11px] text-muted-foreground">Tổng nguồn cung sẵn có</div>
								<div class="mt-1.5 tabular-nums text-sm font-bold">
									{formatQuantity(productEval.inventory.availableStock)} sp
								</div>
								<div class="text-[10px] text-muted-foreground">
									+{formatQuantity(productEval.inventory.totalImportedQuantity)} sp nhập
								</div>
							</div>
							<div>
								<div class="text-[11px] text-muted-foreground">Dự báo tồn cuối kỳ</div>
								<div
									class={`mt-1.5 flex items-center gap-1 tabular-nums text-sm font-bold ${
										productEval.inventory.shortageQuantity > 0 ? 'text-loss' : 'text-profit'
									}`}
								>
									{#if productEval.inventory.shortageQuantity > 0}
										<AlertTriangle class="size-3.5" aria-hidden="true" />
										Thiếu {formatQuantity(Math.ceil(productEval.inventory.shortageQuantity))} sp
									{:else}
										Còn {formatQuantity(Math.round(productEval.inventory.projectedEndingStock))} sp
									{/if}
								</div>
							</div>
							<div>
								<div class="text-[11px] text-muted-foreground">Tồn BQ · Ngày đủ hàng</div>
								<div class="mt-1.5 tabular-nums text-sm font-bold">
									{formatQuantity(Math.round(productEval.inventory.averageInventory))} sp
								</div>
								<div class="text-[10px] text-muted-foreground">
									{productEval.inventory.daysOfCover !== null
										? `~${Math.round(productEval.inventory.daysOfCover)} ngày bán`
										: '—'}
								</div>
							</div>
							<div>
								<div class="text-[11px] text-muted-foreground">Giá vốn BQ gia quyền</div>
								<div class="mt-1.5 tabular-nums text-sm font-bold">
									{formatVND(productEval.inventory.weightedAverageUnitCost)}
								</div>
								<div class="text-[10px] text-muted-foreground">
									Phí VC lô: {formatVND(productEval.inventory.totalBatchShippingFee)}
								</div>
							</div>
						</div>

						{#if showAddBatchForm}
							<form
								onsubmit={handleCreateBatch}
								class="space-y-3 rounded-lg border bg-sky-50/50 p-4 dark:bg-sky-500/5"
							>
								<div class="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
									<div>
										<Label for="det-b-date" class="text-xs">Ngày nhập</Label>
										<Input id="det-b-date" type="date" bind:value={batchDate} class="mt-1 h-8 bg-card text-xs" />
									</div>
									<div>
										<Label for="det-b-qty" class="text-xs">Số lượng nhập (sp) *</Label>
										<Input
											id="det-b-qty"
											type="number"
											inputmode="numeric"
											required
											min="1"
											step="1"
											bind:value={batchQty}
											class="mt-1 h-8 bg-card tabular-nums text-xs"
										/>
									</div>
									<div>
										<Label for="det-b-cost" class="text-xs">Đơn giá nhập (₫/sp) *</Label>
										<Input
											id="det-b-cost"
											type="number"
											inputmode="numeric"
											required
											min="0"
											step="any"
											bind:value={batchUnitCost}
											class="mt-1 h-8 bg-card tabular-nums text-xs"
										/>
									</div>
									<div>
										<Label for="det-b-ship" class="text-xs">Phí VC lô (₫)</Label>
										<Input
											id="det-b-ship"
											type="number"
											inputmode="numeric"
											min="0"
											step="any"
											bind:value={batchShippingFee}
											class="mt-1 h-8 bg-card tabular-nums text-xs"
										/>
									</div>
									<div>
										<Label for="det-b-note" class="text-xs">Ghi chú</Label>
										<Input
											id="det-b-note"
											type="text"
											placeholder="Nhà cung cấp..."
											bind:value={batchNote}
											class="mt-1 h-8 bg-card text-xs"
										/>
									</div>
								</div>
								<div class="flex justify-end gap-2">
									<Button type="button" size="sm" variant="outline" onclick={() => (showAddBatchForm = false)}>
										Hủy
									</Button>
									<Button type="submit" size="sm">Lưu lượt nhập</Button>
								</div>
							</form>
						{/if}

						<div class="overflow-x-auto rounded-lg border">
							<Table class="min-w-[740px]">
								<TableHeader class="bg-muted/70">
									<TableRow>
										<TableHead class="w-24 px-3 text-xs">Mã phiếu</TableHead>
										<TableHead class="w-36 px-3 text-xs">Ngày nhập</TableHead>
										<TableHead class="w-28 px-3 text-xs">SL nhập</TableHead>
										<TableHead class="w-32 px-3 text-xs">Đơn giá (₫)</TableHead>
										<TableHead class="w-32 px-3 text-xs">Phí VC (₫)</TableHead>
										<TableHead class="px-3 text-right text-xs">Thành tiền lô</TableHead>
										<TableHead class="w-12 px-3 text-right"></TableHead>
									</TableRow>
								</TableHeader>
								<TableBody>
									{#each product.importBatches as batch (batch.id)}
										<TableRow>
											<TableCell class="px-3 font-mono text-xs font-semibold text-primary">
												{batch.code}
											</TableCell>
											<TableCell class="px-3">
												<Input type="date" bind:value={batch.date} class="h-8 text-xs" />
											</TableCell>
											<TableCell class="px-3">
												<Input
													type="number"
													inputmode="numeric"
													min="1"
													step="1"
													bind:value={batch.quantity}
													class="h-8 tabular-nums text-xs"
												/>
											</TableCell>
											<TableCell class="px-3">
												<Input
													type="number"
													inputmode="numeric"
													min="0"
													step="any"
													bind:value={batch.unitCost}
													class="h-8 tabular-nums text-xs"
												/>
											</TableCell>
											<TableCell class="px-3">
												<Input
													type="number"
													inputmode="numeric"
													min="0"
													step="any"
													bind:value={batch.shippingFee}
													class="h-8 tabular-nums text-xs"
												/>
											</TableCell>
											<TableCell class="px-3 text-right tabular-nums text-xs font-semibold">
												{formatVND(batch.quantity * batch.unitCost + batch.shippingFee)}
											</TableCell>
											<TableCell class="px-3 text-right">
												<Button
													type="button"
													size="icon-xs"
													variant="ghost"
													aria-label={`Xóa phiếu nhập ${batch.code}`}
													onclick={() => handleDeleteBatch(batch.id)}
												>
													<Trash2 class="size-3.5 text-muted-foreground" aria-hidden="true" />
												</Button>
											</TableCell>
										</TableRow>
									{:else}
										<TableRow>
											<TableCell colspan={7} class="py-6 text-center text-xs text-muted-foreground">
												Sản phẩm chưa có lượt nhập kho nào. Bấm "+ Thêm lượt nhập kho" để tạo phiếu nhập.
											</TableCell>
										</TableRow>
									{/each}
								</TableBody>
							</Table>
						</div>
					</CardContent>
				</Card>
			</TabsContent>

			<!-- TAB 3: CHI PHÍ RIÊNG CỦA SẢN PHẨM -->
			<TabsContent value="costs" class="mt-4 space-y-4">
				<Card class="border shadow-none">
					<CardHeader class="border-b px-5 py-3.5">
						<div class="flex flex-wrap items-center justify-between gap-2">
							<div class="flex items-center gap-2">
								<ReceiptText class="size-4 text-primary" aria-hidden="true" />
								<div>
									<CardTitle class="text-sm font-semibold">
										Chi phí gắn riêng cho {product.name}
									</CardTitle>
									<CardDescription class="text-xs">
										Ví dụ: bao bì riêng, quảng cáo riêng cho SP, hoa hồng CTV... (đồng bộ 2 chiều với Sổ quỹ)
									</CardDescription>
								</div>
							</div>

							<Button type="button" size="sm" onclick={() => (showAddCostForm = !showAddCostForm)}>
								{#if showAddCostForm}
									<X class="size-3.5" aria-hidden="true" />
									Đóng biểu mẫu
								{:else}
									<Plus class="size-3.5" aria-hidden="true" />
									Thêm chi phí sản phẩm
								{/if}
							</Button>
						</div>
					</CardHeader>

					<CardContent class="space-y-4 p-5">
						{#if showAddCostForm}
							<form
								onsubmit={handleCreateProductCost}
								class="space-y-3 rounded-lg border bg-sky-50/50 p-4 dark:bg-sky-500/5"
							>
								<div class="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
									<div>
										<Label for="pc-prod-name" class="text-xs">Tên khoản chi *</Label>
										<Input
											id="pc-prod-name"
											type="text"
											required
											placeholder="Ví dụ: Hộp đựng cao cấp, Ads riêng SP"
											bind:value={costName}
											class="mt-1 h-8 bg-card text-xs"
										/>
									</div>
									<div>
										<Label for="pc-prod-group" class="text-xs">Nhóm chi phí</Label>
										<select
											id="pc-prod-group"
											bind:value={costGroup}
											class="mt-1 flex h-8 w-full rounded-md border border-input bg-card px-2 text-xs"
										>
											{#each (['A', 'B', 'C', 'D'] as CostGroupCode[]) as code (code)}
												<option value={code}>{COST_GROUP_LABELS[code]}</option>
											{/each}
										</select>
									</div>
									<div>
										<Label for="pc-prod-basis" class="text-xs">Cách tính</Label>
										<select
											id="pc-prod-basis"
											bind:value={costBasis}
											class="mt-1 flex h-8 w-full rounded-md border border-input bg-card px-2 text-xs"
										>
											{#each basisKeys as b (b)}
												<option value={b}>{COST_BASIS_LABELS[b]}</option>
											{/each}
										</select>
									</div>
									<div>
										<Label for="pc-prod-amt" class="text-xs">
											Định mức ({isPercentBasis(costBasis) ? '%' : '₫'}) *
										</Label>
										<Input
											id="pc-prod-amt"
											type="number"
											inputmode="decimal"
											required
											min="0"
											step="any"
											bind:value={costAmount}
											class="mt-1 h-8 bg-card tabular-nums text-xs"
										/>
									</div>
								</div>
								<div class="flex justify-end gap-2">
									<Button type="button" size="sm" variant="outline" onclick={() => (showAddCostForm = false)}>
										Hủy
									</Button>
									<Button type="submit" size="sm">Lưu chi phí SP</Button>
								</div>
							</form>
						{/if}

						<div class="overflow-x-auto rounded-lg border">
							<Table class="min-w-[760px]">
								<TableHeader class="bg-muted/70">
									<TableRow>
										<TableHead class="w-14 px-3 text-xs">Dùng</TableHead>
										<TableHead class="w-24 px-3 text-xs">Mã phiếu</TableHead>
										<TableHead class="min-w-48 px-3 text-xs">Khoản chi của sản phẩm</TableHead>
										<TableHead class="w-24 px-3 text-xs">Nhóm</TableHead>
										<TableHead class="w-44 px-3 text-xs">Cách tính</TableHead>
										<TableHead class="w-32 px-3 text-xs">Định mức</TableHead>
										<TableHead class="px-3 text-right text-xs">Chi phí / tháng</TableHead>
										<TableHead class="w-12 px-3 text-right"></TableHead>
									</TableRow>
								</TableHeader>
								<TableBody>
									<TableRow class="bg-muted/30">
										<TableCell class="px-3"><Badge variant="secondary" class="text-[10px]">Tự động</Badge></TableCell>
										<TableCell class="px-3 font-mono text-xs font-semibold text-primary">COGS</TableCell>
										<TableCell class="px-3 text-xs font-medium">
											Giá vốn hàng bán + Phí VC các lượt nhập lô
										</TableCell>
										<TableCell class="px-3 text-xs">Nhóm A</TableCell>
										<TableCell class="px-3 text-xs text-muted-foreground">Tự động từ tồn & nhập kho</TableCell>
										<TableCell class="px-3 text-xs text-muted-foreground">
											{formatVND(productEval.effectiveUnitCost)}/sp
										</TableCell>
										<TableCell class="px-3 text-right tabular-nums text-xs font-bold">
											{formatVND(productEval.cogs + productEval.inventory.totalBatchShippingFee)}
										</TableCell>
										<TableCell class="px-3"></TableCell>
									</TableRow>

									{#each productCostItems as item (item.id)}
										{@const ev = evaluatedCostById.get(item.id)}
										<TableRow class={!item.active ? 'opacity-50' : ''}>
											<TableCell class="px-3">
												<Switch bind:checked={item.active} aria-label={`Áp dụng ${item.name}`} />
											</TableCell>
											<TableCell class="px-3 font-mono text-xs font-semibold text-primary">
												{item.code}
											</TableCell>
											<TableCell class="px-3">
												<Input type="text" bind:value={item.name} class="h-8 text-xs" />
											</TableCell>
											<TableCell class="px-3">
												<select bind:value={item.group} class="h-8 w-full rounded-md border border-input bg-card px-2 text-xs">
													<option value="A">Nhóm A</option>
													<option value="B">Nhóm B</option>
													<option value="C">Nhóm C</option>
													<option value="D">Nhóm D</option>
												</select>
											</TableCell>
											<TableCell class="px-3">
												<select bind:value={item.basis} class="h-8 w-full rounded-md border border-input bg-card px-2 text-xs">
													{#each basisKeys as b (b)}
														<option value={b}>{COST_BASIS_LABELS[b]}</option>
													{/each}
												</select>
											</TableCell>
											<TableCell class="px-3">
												<Input
													type="number"
													inputmode="decimal"
													min="0"
													step="any"
													bind:value={item.amount}
													class="h-8 tabular-nums text-xs"
												/>
											</TableCell>
											<TableCell class="px-3 text-right tabular-nums text-xs font-semibold">
												{formatVND(ev?.computedCost ?? 0)}
											</TableCell>
											<TableCell class="px-3 text-right">
												<Button
													type="button"
													size="icon-xs"
													variant="ghost"
													aria-label={`Xóa ${item.code}`}
													onclick={() => handleDeleteCost(item.id)}
												>
													<Trash2 class="size-3.5 text-muted-foreground" aria-hidden="true" />
												</Button>
											</TableCell>
										</TableRow>
									{:else}
										<TableRow>
											<TableCell colspan={8} class="py-5 text-center text-xs text-muted-foreground">
												Chưa có khoản chi riêng nào gắn với sản phẩm này. Bấm "+ Thêm chi phí sản phẩm" nếu sản phẩm có chi phí đóng gói/ads riêng.
											</TableCell>
										</TableRow>
									{/each}
								</TableBody>
							</Table>
						</div>
					</CardContent>
				</Card>
			</TabsContent>

			<!-- TAB 4: PHÂN TÍCH — ÁP DỤNG PHƯƠNG PHÁP TÍNH CHO SẢN PHẨM -->
			<TabsContent value="analysis" class="mt-4 space-y-4">
				<!-- Dự báo xu hướng giá vốn nhập từ các lượt nhập hàng (Bình phương tối thiểu) -->
				<Card class="border shadow-none">
					<CardHeader class="border-b px-5 py-3.5">
						<CardTitle class="text-sm font-semibold">
							1. Dự báo xu hướng đơn giá nhập (Bình phương tối thiểu trên chuỗi phiếu nhập)
						</CardTitle>
						<CardDescription class="text-xs">
							Khớp đường thẳng hồi quy theo thứ tự các lượt nhập hàng để dự báo đơn giá nhập lô kế tiếp
						</CardDescription>
					</CardHeader>
					<CardContent class="grid gap-4 p-5 sm:grid-cols-3 text-xs">
						<div class="rounded-lg border bg-muted/30 p-3.5">
							<div class="text-[11px] text-muted-foreground">Giá vốn BQ gia quyền hiện tại</div>
							<div class="mt-1 tabular-nums text-base font-bold">
								{formatVND(productEval.inventory.weightedAverageUnitCost)}/sp
							</div>
						</div>
						<div class="rounded-lg border bg-muted/30 p-3.5">
							<div class="text-[11px] text-muted-foreground">Dự báo đơn giá nhập lô kế tiếp</div>
							<div class="mt-1 flex items-center gap-1.5 tabular-nums text-base font-bold">
								{#if productEval.inventory.predictedNextImportCost !== null}
									<span>{formatVND(productEval.inventory.predictedNextImportCost)}/sp</span>
									{#if (productEval.inventory.importCostSlope ?? 0) > 0}
										<TrendingUp class="size-4 text-loss" aria-hidden="true" />
									{:else if (productEval.inventory.importCostSlope ?? 0) < 0}
										<TrendingDown class="size-4 text-profit" aria-hidden="true" />
									{/if}
								{:else}
									<span class="text-xs font-normal text-muted-foreground">Cần ≥ 2 lượt nhập hàng</span>
								{/if}
							</div>
						</div>
						<div class="rounded-lg border bg-muted/30 p-3.5">
							<div class="text-[11px] text-muted-foreground">Hệ số góc xu hướng (độ dốc)</div>
							<div class="mt-1 tabular-nums text-base font-bold">
								{#if productEval.inventory.importCostSlope !== null}
									{productEval.inventory.importCostSlope >= 0 ? '+' : ''}{formatVND(
										productEval.inventory.importCostSlope
									)}/lượt
								{:else}
									—
								{/if}
							</div>
						</div>
					</CardContent>
				</Card>

				<!-- Khớp hàm cầu D(p) & Nội suy bảng chiết khấu nhập sỉ -->
				<div class="grid items-start gap-4 lg:grid-cols-2">
					<Card class="border shadow-none">
						<CardHeader class="border-b px-5 py-3.5">
							<div class="flex items-center justify-between gap-2">
								<div>
									<CardTitle class="text-sm font-semibold">
										2. Khớp hàm cầu x = D(p) (Bình phương tối thiểu)
									</CardTitle>
									<CardDescription class="text-xs">
										Ước lượng sức mua theo giá bán & tìm giá tối ưu p* (Golden Section Search)
									</CardDescription>
								</div>
								<Switch
									id="an-demand-switch"
									checked={product.demandMode === 'fitted'}
									onCheckedChange={(checked) => {
										if (product) product.demandMode = checked ? 'fitted' : 'fixed';
									}}
								/>
							</div>
						</CardHeader>

						<CardContent class="space-y-4 p-5">
							{#if product.demandMode === 'fitted'}
								<div class="flex flex-wrap items-center justify-between gap-2">
									<div class="flex flex-wrap gap-1.5">
										{#each [
											{ id: 'power', label: 'Lũy thừa a·pᵇ' },
											{ id: 'linear', label: 'Tuyến tính' },
											{ id: 'exponential', label: 'Hàm mũ a·eᵇᵖ' }
										] as opt (opt.id)}
											<Button
												type="button"
												size="xs"
												variant={product.demandModelType === opt.id ? 'default' : 'outline'}
												onclick={() => {
													if (product) {
														product.demandModelType = opt.id as 'power' | 'linear' | 'exponential';
													}
												}}
											>
												{opt.label}
											</Button>
										{/each}
									</div>
									<Button type="button" size="xs" variant="outline" onclick={addDemandSample}>
										<Plus class="size-3.5" aria-hidden="true" />
										Thêm mốc
									</Button>
								</div>

								<div class="overflow-x-auto rounded-lg border">
									<Table>
										<TableHeader class="bg-muted/70">
											<TableRow>
												<TableHead class="w-9 px-2 text-xs">#</TableHead>
												<TableHead class="px-2 text-xs">Giá bán p (₫)</TableHead>
												<TableHead class="px-2 text-xs">Sản lượng x (sp)</TableHead>
												<TableHead class="w-10 px-2 text-right"></TableHead>
											</TableRow>
										</TableHeader>
										<TableBody>
											{#each product.demandSamples as sample, idx (idx)}
												<TableRow>
													<TableCell class="px-2 text-xs text-muted-foreground">{idx + 1}</TableCell>
													<TableCell class="px-2">
														<Input type="number" min="0" step="any" bind:value={sample.x} class="h-8 tabular-nums text-xs" />
													</TableCell>
													<TableCell class="px-2">
														<Input type="number" min="0" step="1" bind:value={sample.y} class="h-8 tabular-nums text-xs" />
													</TableCell>
													<TableCell class="px-2 text-right">
														<Button
															type="button"
															size="icon-xs"
															variant="ghost"
															disabled={product.demandSamples.length <= 2}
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

								{#if productEval.demandFitError}
									<Alert variant="destructive">
										<AlertDescription class="text-xs">{productEval.demandFitError}</AlertDescription>
									</Alert>
								{:else if productEval.demandFit}
									<div class="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-sky-200 bg-sky-50/70 p-3 text-xs dark:border-sky-500/30 dark:bg-sky-500/10">
										<div class="font-mono font-semibold">{productEval.demandFit.equationLabel}</div>
										<div class="flex gap-1.5">
											<Badge variant="secondary">R² = {formatPercent(productEval.demandFit.rSquared * 100, 2)}</Badge>
											<Badge variant="outline">RMSE = {formatQuantity(productEval.demandFit.rmse)} sp</Badge>
										</div>
									</div>
								{/if}
							{:else}
								<p class="rounded-lg border border-dashed p-5 text-center text-xs text-muted-foreground">
									Bật công tắc phía trên để khớp hàm cầu x = D(p) bằng Bình phương tối thiểu và tìm giá tối ưu p*.
								</p>
							{/if}
						</CardContent>
					</Card>

					<Card class="border shadow-none">
						<CardHeader class="border-b px-5 py-3.5">
							<div class="flex items-center justify-between gap-2">
								<div>
									<CardTitle class="text-sm font-semibold">
										3. Nội suy bảng giá chiết khấu nhập sỉ
									</CardTitle>
									<CardDescription class="text-xs">
										Áp dụng Cubic Spline, Tuyến tính từng đoạn hoặc Đa thức Newton theo bậc SL
									</CardDescription>
								</div>
								<Switch id="an-tier-switch" bind:checked={product.useTieredWholesale} />
							</div>
						</CardHeader>

						<CardContent class="space-y-4 p-5">
							{#if product.useTieredWholesale}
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
												variant={product.interpolationMethod === m.id ? 'default' : 'outline'}
												onclick={() => {
													if (product) {
														product.interpolationMethod = m.id as
															| 'cubic-spline'
															| 'piecewise-linear'
															| 'newton';
													}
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

								<div class="overflow-x-auto rounded-lg border">
									<Table>
										<TableHeader class="bg-muted/70">
											<TableRow>
												<TableHead class="px-2 text-xs">Mốc SL (sp)</TableHead>
												<TableHead class="px-2 text-xs">Đơn giá nhập (₫)</TableHead>
												<TableHead class="w-10 px-2 text-right"></TableHead>
											</TableRow>
										</TableHeader>
										<TableBody>
											{#each product.wholesaleTiers as tier, idx (idx)}
												<TableRow>
													<TableCell class="px-2">
														<Input type="number" min="1" step="1" bind:value={tier.x} class="h-8 tabular-nums text-xs" />
													</TableCell>
													<TableCell class="px-2">
														<Input type="number" min="0" step="any" bind:value={tier.y} class="h-8 tabular-nums text-xs" />
													</TableCell>
													<TableCell class="px-2 text-right">
														<Button
															type="button"
															size="icon-xs"
															variant="ghost"
															disabled={product.wholesaleTiers.length <= 2}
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
							{:else}
								<p class="rounded-lg border border-dashed p-5 text-center text-xs text-muted-foreground">
									Đang sử dụng giá vốn bình quân từ tồn đầu & các lượt nhập hàng ({formatVND(
										productEval.inventory.weightedAverageUnitCost
									)}/sp). Bật công tắc để áp dụng nội suy bảng chiết khấu.
								</p>
							{/if}
						</CardContent>
					</Card>
				</div>

				<!-- Biểu đồ P(p) & D(p) + Bảng so sánh nghiệm giá hòa vốn -->
				{#if product.demandMode === 'fitted'}
					<BreakEvenChart {scenario} {analysis} mode="price" {onApplyOptimalPrice} />

					{#if analysis.priceBreakEven.comparisons.length > 0}
						{@const firstPriceComp = analysis.priceBreakEven.comparisons[0]}
						<Card class="border shadow-none">
							<CardHeader class="border-b px-5 py-3.5">
								<CardTitle class="text-sm font-semibold">
									4. Kiểm chứng giải PT phi tuyến theo giá bán P(p) = 0
								</CardTitle>
								<CardDescription class="text-xs">
									So sánh tốc độ hội tụ tìm ngưỡng giá hòa vốn cho {product.name}
								</CardDescription>
							</CardHeader>
							<CardContent class="p-0">
								<div class="overflow-x-auto">
									<Table>
										<TableHeader class="bg-muted/70">
											<TableRow>
												<TableHead class="px-4 text-xs">Phương pháp</TableHead>
												<TableHead class="px-4 text-right text-xs">Nghiệm giá p*</TableHead>
												<TableHead class="px-4 text-right text-xs">Số bước lặp</TableHead>
												<TableHead class="px-4 text-right text-xs">|P(p*)|</TableHead>
												<TableHead class="px-4 text-right text-xs">Trạng thái</TableHead>
											</TableRow>
										</TableHeader>
										<TableBody>
											{#each [
												{ label: 'Chia đôi (Bisection)', r: firstPriceComp.bisection },
												{ label: 'Dây cung (Secant)', r: firstPriceComp.secant },
												{ label: 'Newton-Raphson', r: firstPriceComp.newton }
											] as row (row.label)}
												<TableRow>
													<TableCell class="px-4 text-xs font-medium">{row.label}</TableCell>
													<TableCell class="px-4 text-right font-mono text-xs">
														{row.r.root !== null ? formatVND(row.r.root) : '—'}
													</TableCell>
													<TableCell class="px-4 text-right font-mono text-xs">{row.r.iterations}</TableCell>
													<TableCell class="px-4 text-right font-mono text-xs">
														{row.r.fx !== null ? formatScientific(Math.abs(row.r.fx)) : '—'}
													</TableCell>
													<TableCell class="px-4 text-right">
														<Badge variant={row.r.converged ? 'secondary' : 'destructive'}>
															{row.r.converged ? 'Hội tụ' : 'Chưa hội tụ'}
														</Badge>
													</TableCell>
												</TableRow>
											{/each}
										</TableBody>
									</Table>
								</div>
							</CardContent>
						</Card>
					{/if}
				{/if}

				<!-- 5. Biên độ sai số tự động tính toán & Sai số truyền lan của riêng sản phẩm -->
				<Card class="border shadow-none">
					<CardHeader class="border-b px-5 py-3.5">
						<CardTitle class="text-sm font-semibold">
							5. Biên độ sai số tự tính toán & Sai số truyền lan cho {product.name}
						</CardTitle>
						<CardDescription class="text-xs">
							Tự động suy ra từ hệ số biến thiên (CV) của chuỗi phiếu nhập & RMSE hàm cầu D(p)
						</CardDescription>
					</CardHeader>
					<CardContent class="space-y-4 p-5 text-xs">
						<div class="grid gap-3 sm:grid-cols-3">
							<div class="rounded-lg border bg-muted/30 p-3">
								<div class="text-[11px] text-muted-foreground">Biên sai số giá bán Δpᵢ</div>
								<div class="mt-0.5 font-mono text-base font-bold">
									±{productEval.uncertainty.pricePercent.toFixed(2)}%
								</div>
								<div class="mt-0.5 text-[10px] text-muted-foreground">
									{productEval.uncertainty.priceSource}
								</div>
							</div>
							<div class="rounded-lg border bg-muted/30 p-3">
								<div class="text-[11px] text-muted-foreground">Biên sai số sản lượng Δxᵢ</div>
								<div class="mt-0.5 font-mono text-base font-bold">
									±{productEval.uncertainty.quantityPercent.toFixed(2)}%
								</div>
								<div class="mt-0.5 text-[10px] text-muted-foreground">
									{productEval.uncertainty.quantitySource}
								</div>
							</div>
							<div class="rounded-lg border bg-muted/30 p-3">
								<div class="text-[11px] text-muted-foreground">Biên sai số giá vốn Δcᵢ</div>
								<div class="mt-0.5 font-mono text-base font-bold">
									±{productEval.uncertainty.unitCostPercent.toFixed(2)}%
								</div>
								<div class="mt-0.5 text-[10px] text-muted-foreground">
									{productEval.uncertainty.unitCostSource}
								</div>
							</div>
						</div>

						<div class="grid gap-3 sm:grid-cols-2">
							<div class="rounded-md border p-3">
								<div class="text-[11px] text-muted-foreground">Sai số đóng góp ròng (Worst-case)</div>
								<div class="mt-0.5 font-mono text-sm font-semibold">
									±{formatVND(productEval.uncertainty.contributionError.maxAbsoluteError)}
								</div>
							</div>
							<div class="rounded-md border p-3">
								<div class="text-[11px] text-muted-foreground">Sai số đóng góp ròng (RSS)</div>
								<div class="mt-0.5 font-mono text-sm font-semibold">
									±{formatVND(productEval.uncertainty.contributionError.rssAbsoluteError)}
								</div>
							</div>
						</div>
					</CardContent>
				</Card>
			</TabsContent>
		</Tabs>
	</div>
{/if}
