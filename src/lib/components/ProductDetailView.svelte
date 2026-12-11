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
	import { Tabs, TabsContent, TabsList, TabsTrigger } from '#lib/components/ui/tabs/index.js';
	import SplineKnotsCard from './SplineKnotsCard.svelte';
	import {
		COST_BASIS_LABELS,
		COST_GROUP_LABELS,
		buildDemandModel,
		createCostLedgerItem,
		createImportBatch,
		formatVND,
		type CostBasisType,
		type CostGroupCode,
		type FinancialScenarioInput
	} from '#lib/finance';
	import {
		ArrowLeft,
		Package,
		Plus,
		ReceiptText,
		Trash2,
		Truck,
		X
	} from '@lucide/svelte';

	interface Props {
		scenario: FinancialScenarioInput;
		onBackToProducts: () => void;
	}

	let {
		scenario = $bindable(),
		onBackToProducts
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

	// Chỉ dùng để khóa ô sản lượng khi đã có ≥ 2 mốc bán (sản lượng do spline D(p) quyết định)
	let demandModel = $derived(product ? buildDemandModel(product) : null);

	let productCostItems = $derived(
		product ? scenario.costItems.filter((c) => c.productId === product.id) : []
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
		if (!product) return;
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
		if (!product) return;
		product.wholesaleTiers = product.wholesaleTiers.filter((_, i) => i !== index);
	}
</script>

{#if !product}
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
				<TabsTrigger value="info" class="text-xs">1. Thông tin cơ bản</TabsTrigger>
				<TabsTrigger value="inventory" class="text-xs">
					2. Kho & Nhập kho ({product.importBatches.length})
				</TabsTrigger>
				<TabsTrigger value="costs" class="text-xs">
					3. Chi phí sản phẩm ({productCostItems.length})
				</TabsTrigger>
				<TabsTrigger value="knots" class="text-xs">
					4. Mốc nội suy ({product.demandSamples.length + product.wholesaleTiers.length})
				</TabsTrigger>
			</TabsList>

			<!-- TAB 1: THÔNG TIN & SỐ LIỆU SẢN PHẨM -->
			<TabsContent value="info" class="mt-4 space-y-4">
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
								{#if demandModel?.spline}
									<span class="text-primary">(nội suy spline D(p))</span>
								{/if}
							</Label>
							<Input
								id="detail-qty"
								type="number"
								inputmode="numeric"
								min="0"
								step="1"
								disabled={!!demandModel?.spline}
								value={demandModel?.spline
									? Math.round(demandModel.quantityAtPrice(product.price))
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
						<div class="grid gap-3 rounded-lg border bg-muted/35 p-3.5 text-xs sm:grid-cols-3">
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
										<TableHead class="w-12 px-3 text-right"></TableHead>
									</TableRow>
								</TableHeader>
								<TableBody>
									{#each productCostItems as item (item.id)}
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
											<TableCell colspan={7} class="py-5 text-center text-xs text-muted-foreground">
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

			<!-- TAB 4: MỐC NỘI SUY SPLINE (THUẦN NHẬP LIỆU) -->
			<TabsContent value="knots" class="mt-4 space-y-4">
				<div class="grid items-start gap-4 lg:grid-cols-2">
					<SplineKnotsCard
						title="Mốc bán hàng → hàm sản lượng x = D(p)"
						description="Mỗi mốc: giá bán p và sản lượng bán được/tháng tại mức giá đó"
						bind:knots={product.demandSamples}
						xLabel="Giá bán p (₫)"
						yLabel="Sản lượng x (sp)"
						emptyNote="Từ ≥ 2 mốc, sản lượng và doanh thu R(p) = p·D(p) được nội suy Spline tự động (khóa bật); ít hơn 2 mốc thì dùng sản lượng dự kiến nhập tay. Kết quả xem ở trang Báo cáo tài chính."
						onAdd={addDemandSample}
						onRemove={removeDemandSample}
					/>

					<SplineKnotsCard
						title="Mốc giá vốn theo lô → hàm giá vốn c(Q)"
						description="Mỗi mốc: số lượng một lô nhập Q và đơn giá nhập tương ứng"
						bind:knots={product.wholesaleTiers}
						xLabel="Số lượng lô Q (sp)"
						yLabel="Đơn giá nhập c (₫)"
						emptyNote="Từ ≥ 2 mốc, giá vốn được nội suy Spline tự động (khóa bật); ít hơn 2 mốc thì dùng giá vốn bình quân gia quyền từ tồn đầu & phiếu nhập. Kết quả xem ở trang Báo cáo tài chính."
						onAdd={addWholesaleTier}
						onRemove={removeWholesaleTier}
					/>
				</div>
			</TabsContent>
		</Tabs>
	</div>
{/if}
