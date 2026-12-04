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
		createImportBatch,
		createProductItem,
		formatPercent,
		formatQuantity,
		formatVND,
		type FinancialAnalysisResult,
		type FinancialScenarioInput
	} from '#lib/finance';
	import {
		AlertTriangle,
		Package,
		Plus,
		Search,
		SlidersHorizontal,
		Trash2,
		TrendingDown,
		TrendingUp,
		Truck,
		X
	} from '@lucide/svelte';

	interface Props {
		scenario: FinancialScenarioInput;
		analysis: FinancialAnalysisResult;
		onApplyOptimalPrice: (optimalPrice: number) => void;
	}

	let { scenario = $bindable(), analysis, onApplyOptimalPrice }: Props = $props();

	let searchQuery = $state('');
	let statusFilter: 'all' | 'active' | 'inactive' = $state('all');
	let categoryFilter = $state('all');
	let showAddForm = $state(false);
	let showAddBatchForm = $state(false);

	// Form thêm sản phẩm mới
	let draftSku = $state('');
	let draftName = $state('');
	let draftCategory = $state('');
	let draftPrice = $state(250_000);
	let draftUnitCost = $state(130_000);
	let draftStock = $state(50);
	let draftQty = $state(100);

	// Form thêm lượt nhập hàng mới cho sản phẩm đang chọn
	let batchDate = $state(new Date().toISOString().slice(0, 10));
	let batchQty = $state(100);
	let batchUnitCost = $state(130_000);
	let batchShippingFee = $state(250_000);
	let batchNote = $state('');

	let categories = $derived(
		Array.from(new Set(scenario.products.map((p) => p.category).filter(Boolean)))
	);

	let resultById = $derived(new Map(analysis.productResults.map((r) => [r.id, r])));

	let filteredProducts = $derived(
		scenario.products.filter((prod) => {
			if (statusFilter === 'active' && !prod.active) return false;
			if (statusFilter === 'inactive' && prod.active) return false;
			if (categoryFilter !== 'all' && prod.category !== categoryFilter) return false;
			const q = searchQuery.trim().toLowerCase();
			if (q) {
				const hit =
					prod.name.toLowerCase().includes(q) ||
					prod.sku.toLowerCase().includes(q) ||
					prod.category.toLowerCase().includes(q);
				if (!hit) return false;
			}
			return true;
		})
	);

	let selectedProduct = $derived(
		scenario.products.find((p) => p.id === scenario.selectedProductId) ?? scenario.products[0] ?? null
	);

	let selectedEval = $derived(
		selectedProduct ? (resultById.get(selectedProduct.id) ?? null) : null
	);

	function handleCreateProduct(event: SubmitEvent) {
		event.preventDefault();
		const created = createProductItem(scenario.products.length, {
			sku: draftSku,
			name: draftName,
			category: draftCategory,
			price: Number(draftPrice) || 100_000,
			unitCost: Number(draftUnitCost) || 50_000,
			stockQuantity: Math.max(0, Number(draftStock) || 0),
			expectedQuantity: Number(draftQty) || 50
		});
		scenario.products = [...scenario.products, created];
		scenario.selectedProductId = created.id;
		batchUnitCost = created.unitCost;
		draftSku = '';
		draftName = '';
		draftCategory = '';
		draftPrice = 250_000;
		draftUnitCost = 130_000;
		draftStock = 50;
		draftQty = 100;
		showAddForm = false;
	}

	function handleDeleteProduct(id: string) {
		scenario.products = scenario.products.filter((p) => p.id !== id);
		if (scenario.selectedProductId === id) {
			scenario.selectedProductId = scenario.products[0]?.id ?? '';
		}
	}

	function openAddBatchForm() {
		if (selectedProduct) {
			batchUnitCost = selectedProduct.unitCost;
		}
		showAddBatchForm = !showAddBatchForm;
	}

	function handleCreateBatch(event: SubmitEvent) {
		event.preventDefault();
		if (!selectedProduct) return;
		const totalExistingBatches = scenario.products.reduce(
			(acc, p) => acc + p.importBatches.length,
			0
		);
		const created = createImportBatch(totalExistingBatches, {
			date: batchDate,
			quantity: Number(batchQty) || 1,
			unitCost: Number(batchUnitCost) || 0,
			shippingFee: Number(batchShippingFee) || 0,
			note: batchNote
		});
		selectedProduct.importBatches = [...selectedProduct.importBatches, created];
		batchNote = '';
		showAddBatchForm = false;
	}

	function handleDeleteBatch(batchId: string) {
		if (!selectedProduct) return;
		selectedProduct.importBatches = selectedProduct.importBatches.filter((b) => b.id !== batchId);
	}

	function addDemandSample() {
		if (!selectedProduct) return;
		const last = selectedProduct.demandSamples.at(-1);
		const nextPrice = last ? Math.round(last.x * 1.1) : Math.round(selectedProduct.price * 1.1);
		const nextQty = last ? Math.max(10, Math.round(last.y * 0.85)) : 100;
		selectedProduct.demandSamples = [
			...selectedProduct.demandSamples,
			{ x: nextPrice, y: nextQty }
		];
	}

	function removeDemandSample(index: number) {
		if (!selectedProduct || selectedProduct.demandSamples.length <= 2) return;
		selectedProduct.demandSamples = selectedProduct.demandSamples.filter((_, i) => i !== index);
	}

	function addWholesaleTier() {
		if (!selectedProduct) return;
		const last = selectedProduct.wholesaleTiers.at(-1);
		const nextQty = last ? Math.round(last.x * 1.5) : 300;
		const nextCost = last
			? Math.max(1000, Math.round(last.y * 0.94))
			: Math.round(selectedProduct.unitCost * 0.92);
		selectedProduct.wholesaleTiers = [
			...selectedProduct.wholesaleTiers,
			{ x: nextQty, y: nextCost }
		];
	}

	function removeWholesaleTier(index: number) {
		if (!selectedProduct || selectedProduct.wholesaleTiers.length <= 2) return;
		selectedProduct.wholesaleTiers = selectedProduct.wholesaleTiers.filter((_, i) => i !== index);
	}
</script>

<div class="space-y-4">
	<!-- 1. Thanh KPI tóm tắt Danh sách sản phẩm & Tồn kho -->
	<Card class="border shadow-none">
		<CardContent class="p-0">
			<div class="grid divide-y sm:grid-cols-2 sm:divide-y-0 xl:grid-cols-4 xl:divide-x">
				<div class="p-4">
					<div class="text-xs text-muted-foreground">Sản phẩm đang kinh doanh</div>
					<div class="mt-1 tabular-nums text-lg font-bold">
						{analysis.activeProductCount}
						<span class="text-xs font-normal text-muted-foreground">
							/ {analysis.totalProductCount} mã hàng
						</span>
					</div>
				</div>
				<div class="p-4">
					<div class="text-xs text-muted-foreground">Nguồn hàng sẵn có (Tồn + Nhập)</div>
					<div class="mt-1 tabular-nums text-lg font-bold">
						{formatQuantity(analysis.inventorySummary.totalAvailableStock)}
						<span class="text-xs font-normal text-muted-foreground">
							sp ({analysis.inventorySummary.totalImportBatches} lượt nhập)
						</span>
					</div>
				</div>
				<div class="p-4">
					<div class="text-xs text-muted-foreground">Tổng doanh thu danh mục (R)</div>
					<div class="mt-1 tabular-nums text-lg font-bold text-primary">
						{formatVND(analysis.revenue)}
					</div>
				</div>
				<div class="p-4">
					<div class="text-xs text-muted-foreground">Tổng giá vốn hàng bán (COGS)</div>
					<div class="mt-1 tabular-nums text-lg font-bold">
						{formatVND(analysis.costs.productsCogs)}
					</div>
				</div>
			</div>
		</CardContent>
	</Card>

	<!-- 2. Bảng Danh sách sản phẩm (Sapo Product List Screen) -->
	<Card class="border shadow-none">
		<div class="flex flex-wrap items-center justify-between gap-3 border-b px-5 pt-3">
			<div class="flex items-center gap-1" role="tablist" aria-label="Lọc trạng thái sản phẩm">
				{#each [
					{ id: 'all', label: `Tất cả sản phẩm (${scenario.products.length})` },
					{ id: 'active', label: `Đang bán (${analysis.activeProductCount})` },
					{
						id: 'inactive',
						label: `Tạm ngừng (${scenario.products.length - analysis.activeProductCount})`
					}
				] as tab (tab.id)}
					<button
						type="button"
						role="tab"
						aria-selected={statusFilter === tab.id}
						onclick={() => (statusFilter = tab.id as 'all' | 'active' | 'inactive')}
						class={`border-b-2 px-3 pb-2.5 text-xs font-medium transition-colors ${
							statusFilter === tab.id
								? 'border-primary text-primary'
								: 'border-transparent text-muted-foreground hover:text-foreground'
						}`}
					>
						{tab.label}
					</button>
				{/each}
			</div>

			<div class="pb-2.5">
				<Button type="button" size="sm" onclick={() => (showAddForm = !showAddForm)}>
					{#if showAddForm}
						<X class="size-3.5" aria-hidden="true" />
						Đóng biểu mẫu
					{:else}
						<Plus class="size-3.5" aria-hidden="true" />
						Thêm sản phẩm
					{/if}
				</Button>
			</div>
		</div>

		<!-- Biểu mẫu Thêm sản phẩm mới (có Tồn kho đầu kỳ) -->
		{#if showAddForm}
			<form
				onsubmit={handleCreateProduct}
				class="space-y-3 border-b bg-sky-50/50 p-5 dark:bg-sky-500/5"
			>
				<div class="flex items-center justify-between">
					<h2 class="text-xs font-semibold text-foreground">Thêm sản phẩm mới vào danh mục</h2>
					<span class="text-[11px] text-muted-foreground">
						Sau khi thêm có thể nhập nhiều lượt nhập hàng (phiếu nhập) ngay bên dưới
					</span>
				</div>
				<div class="grid gap-3 sm:grid-cols-2 lg:grid-cols-7">
					<div>
						<Label for="new-sku" class="text-xs">Mã SKU</Label>
						<Input
							id="new-sku"
							name="sku"
							type="text"
							placeholder={`SP-${String(scenario.products.length + 1).padStart(3, '0')}`}
							bind:value={draftSku}
							class="mt-1 h-8 bg-card text-xs"
						/>
					</div>
					<div class="lg:col-span-2">
						<Label for="new-name" class="text-xs">Tên sản phẩm *</Label>
						<Input
							id="new-name"
							name="name"
							type="text"
							required
							placeholder="Ví dụ: Áo khoác kaki nam"
							bind:value={draftName}
							class="mt-1 h-8 bg-card text-xs"
						/>
					</div>
					<div>
						<Label for="new-cat" class="text-xs">Loại sản phẩm</Label>
						<Input
							id="new-cat"
							name="category"
							type="text"
							placeholder="Áo khoác"
							bind:value={draftCategory}
							class="mt-1 h-8 bg-card text-xs"
						/>
					</div>
					<div>
						<Label for="new-price" class="text-xs">Giá bán p *</Label>
						<Input
							id="new-price"
							name="price"
							type="number"
							inputmode="numeric"
							required
							min="0"
							step="any"
							bind:value={draftPrice}
							class="mt-1 h-8 bg-card tabular-nums text-xs"
						/>
					</div>
					<div>
						<Label for="new-cost" class="text-xs">Giá vốn c *</Label>
						<Input
							id="new-cost"
							name="unitCost"
							type="number"
							inputmode="numeric"
							required
							min="0"
							step="any"
							bind:value={draftUnitCost}
							class="mt-1 h-8 bg-card tabular-nums text-xs"
						/>
					</div>
					<div>
						<Label for="new-stock" class="text-xs">Tồn đầu kỳ (sp)</Label>
						<Input
							id="new-stock"
							name="stockQuantity"
							type="number"
							inputmode="numeric"
							min="0"
							step="1"
							bind:value={draftStock}
							class="mt-1 h-8 bg-card tabular-nums text-xs"
						/>
					</div>
				</div>

				<div class="flex flex-wrap items-end justify-between gap-3">
					<div class="w-56">
						<Label for="new-qty" class="text-xs">Sản lượng dự kiến bán x (sp/tháng) *</Label>
						<Input
							id="new-qty"
							name="qty"
							type="number"
							inputmode="numeric"
							required
							min="0"
							step="1"
							bind:value={draftQty}
							class="mt-1 h-8 bg-card tabular-nums text-xs"
						/>
					</div>
					<div class="flex gap-2">
						<Button type="button" size="sm" variant="outline" onclick={() => (showAddForm = false)}>
							Hủy
						</Button>
						<Button type="submit" size="sm">Lưu sản phẩm</Button>
					</div>
				</div>
			</form>
		{/if}

		<!-- Search & Category Filter Toolbar -->
		<search class="flex flex-wrap items-center gap-2.5 border-b px-5 py-3">
			<div class="relative min-w-56 flex-1">
				<Search
					class="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-muted-foreground"
					aria-hidden="true"
				/>
				<Input
					type="search"
					aria-label="Tìm kiếm sản phẩm theo mã SKU hoặc tên"
					placeholder="Tìm kiếm theo mã SKU, tên sản phẩm, loại hàng..."
					bind:value={searchQuery}
					class="h-8 pl-8 text-xs"
				/>
			</div>

			{#if categories.length > 0}
				<div class="flex flex-wrap items-center gap-1">
					<Button
						type="button"
						size="xs"
						variant={categoryFilter === 'all' ? 'secondary' : 'outline'}
						onclick={() => (categoryFilter = 'all')}
					>
						Tất cả loại
					</Button>
					{#each categories as cat (cat)}
						<Button
							type="button"
							size="xs"
							variant={categoryFilter === cat ? 'secondary' : 'outline'}
							onclick={() => (categoryFilter = cat)}
						>
							{cat}
						</Button>
					{/each}
				</div>
			{/if}
		</search>

		<!-- Product List Table -->
		<div class="overflow-x-auto">
			<Table>
				<TableHeader class="bg-muted/70">
					<TableRow>
						<TableHead class="w-12 px-2 text-xs">Bán</TableHead>
						<TableHead class="min-w-48 px-2 text-xs">Sản phẩm</TableHead>
						<TableHead class="w-28 px-2 text-xs">Giá bán (₫)</TableHead>
						<TableHead class="w-28 px-2 text-xs">Giá vốn (₫)</TableHead>
						<TableHead class="w-24 px-2 text-xs">Tồn đầu</TableHead>
						<TableHead class="w-24 px-2 text-xs">Bán dự kiến</TableHead>
						<TableHead class="px-2 text-right text-xs">Dự báo kho cuối kỳ</TableHead>
						<TableHead class="px-2 text-right text-xs">Doanh thu · xᵢ*</TableHead>
						<TableHead class="w-24 px-2 text-right text-xs">Thao tác</TableHead>
					</TableRow>
				</TableHeader>
				<TableBody>
					{#each filteredProducts as prod (prod.id)}
						{@const ev = resultById.get(prod.id)}
						{@const isSelected = selectedProduct?.id === prod.id}
						<TableRow
							class={`${!prod.active ? 'opacity-55' : ''} ${
								isSelected ? 'bg-sky-50/70 dark:bg-sky-500/10' : ''
							}`}
						>
							<TableCell class="px-2">
								<Switch
									aria-label={`Bật hoặc tắt kinh doanh ${prod.name}`}
									bind:checked={prod.active}
								/>
							</TableCell>

							<TableCell class="px-2">
								<div class="flex items-start gap-2">
									<div
										class="mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-md border bg-muted/60 text-muted-foreground"
									>
										<Package class="size-3.5" aria-hidden="true" />
									</div>
									<div class="min-w-0">
										<button
											type="button"
											onclick={() => (scenario.selectedProductId = prod.id)}
											class="text-left text-xs font-semibold text-primary hover:underline"
										>
											{prod.name}
										</button>
										<div class="mt-0.5 flex flex-wrap items-center gap-1 text-[10px] text-muted-foreground">
											<span class="font-mono">{prod.sku}</span>
											<span>·</span>
											<span>{prod.category}</span>
											{#if prod.importBatches.length > 0}
												<Badge variant="outline" class="h-4 px-1 text-[9px]">
													{prod.importBatches.length} lượt nhập
												</Badge>
											{/if}
											{#if prod.demandMode === 'fitted'}
												<Badge variant="secondary" class="h-4 px-1 text-[9px]">D(p)</Badge>
											{/if}
										</div>
									</div>
								</div>
							</TableCell>

							<TableCell class="px-2">
								<Input
									type="number"
									inputmode="numeric"
									aria-label={`Giá bán ${prod.name}`}
									min="0"
									step="any"
									bind:value={prod.price}
									class="h-8 tabular-nums text-xs font-medium"
								/>
							</TableCell>

							<TableCell class="px-2">
								{#if prod.useTieredWholesale}
									<div class="space-y-0.5">
										<div class="tabular-nums text-xs font-medium">
											{formatVND(ev?.effectiveUnitCost ?? prod.unitCost)}
										</div>
										<div class="text-[10px] text-primary">Nội suy sỉ</div>
									</div>
								{:else if prod.importBatches.length > 0}
									<div class="space-y-0.5">
										<div class="tabular-nums text-xs font-medium">
											{formatVND(ev?.effectiveUnitCost ?? prod.unitCost)}
										</div>
										<div class="text-[10px] text-muted-foreground">BQ từ phiếu nhập</div>
									</div>
								{:else}
									<Input
										type="number"
										inputmode="numeric"
										aria-label={`Giá vốn ${prod.name}`}
										min="0"
										step="any"
										bind:value={prod.unitCost}
										class="h-8 tabular-nums text-xs"
									/>
								{/if}
							</TableCell>

							<TableCell class="px-2">
								<Input
									type="number"
									inputmode="numeric"
									aria-label={`Tồn kho đầu kỳ ${prod.name}`}
									min="0"
									step="1"
									bind:value={prod.stockQuantity}
									class="h-8 tabular-nums text-xs"
								/>
							</TableCell>

							<TableCell class="px-2">
								{#if prod.demandMode === 'fitted'}
									<div class="space-y-0.5">
										<div class="tabular-nums text-xs font-semibold">
											{formatQuantity(Math.round(ev?.effectiveQuantity ?? 0))} sp
										</div>
										<div class="text-[10px] text-primary">Tự tính D(p)</div>
									</div>
								{:else}
									<Input
										type="number"
										inputmode="numeric"
										aria-label={`Sản lượng dự kiến ${prod.name}`}
										min="0"
										step="1"
										bind:value={prod.expectedQuantity}
										class="h-8 tabular-nums text-xs"
									/>
								{/if}
							</TableCell>

							<TableCell class="px-2 text-right tabular-nums text-xs">
								{#if ev}
									{#if ev.inventory.shortageQuantity > 0}
										<span class="inline-flex items-center gap-1 font-semibold text-loss">
											<AlertTriangle class="size-3" aria-hidden="true" />
											Thiếu {formatQuantity(Math.ceil(ev.inventory.shortageQuantity))} sp
										</span>
									{:else}
										<span class="font-semibold text-profit">
											Còn {formatQuantity(Math.round(ev.inventory.projectedEndingStock))} sp
										</span>
									{/if}
									<div class="text-[10px] text-muted-foreground">
										+{formatQuantity(ev.inventory.totalImportedQuantity)} nhập
										{#if ev.inventory.daysOfCover !== null}
											· ~{Math.round(ev.inventory.daysOfCover)} ngày
										{/if}
									</div>
								{/if}
							</TableCell>

							<TableCell class="px-2 text-right tabular-nums text-xs">
								<div class="font-semibold">{formatVND(ev?.revenue ?? 0)}</div>
								<div class="text-[10px] text-muted-foreground">
									xᵢ* = {ev?.breakEvenQuantity !== null && ev?.breakEvenQuantity !== undefined
										? `${formatQuantity(Math.ceil(ev.breakEvenQuantity))} sp`
										: '—'}
								</div>
							</TableCell>

							<TableCell class="px-2 text-right">
								<div class="inline-flex items-center gap-1">
									<Button
										type="button"
										size="xs"
										variant={isSelected ? 'default' : 'outline'}
										onclick={() => (scenario.selectedProductId = prod.id)}
										title="Nhập lô hàng, hàm cầu D(p) và chiết khấu"
									>
										<SlidersHorizontal class="size-3" aria-hidden="true" />
									</Button>
									<Button
										type="button"
										size="icon-xs"
										variant="ghost"
										aria-label={`Xóa sản phẩm ${prod.name}`}
										onclick={() => handleDeleteProduct(prod.id)}
									>
										<Trash2 class="size-3.5 text-muted-foreground" aria-hidden="true" />
									</Button>
								</div>
							</TableCell>
						</TableRow>
					{:else}
						<TableRow>
							<TableCell colspan={9} class="py-10 text-center">
								<div class="space-y-2">
									<p class="text-xs font-medium text-foreground">
										{scenario.products.length === 0
											? 'Chưa có sản phẩm nào trong danh sách (chế độ dữ liệu trống để demo).'
											: 'Không tìm thấy sản phẩm phù hợp với bộ lọc hiện tại.'}
									</p>
									{#if scenario.products.length === 0}
										<Button type="button" size="sm" onclick={() => (showAddForm = true)}>
											<Plus class="size-3.5" aria-hidden="true" />
											Thêm sản phẩm đầu tiên
										</Button>
									{/if}
								</div>
							</TableCell>
						</TableRow>
					{/each}
				</TableBody>
			</Table>
		</div>
	</Card>

	<!-- 3. CHI TIẾT SẢN PHẨM ĐANG CHỌN: LƯỢT NHẬP HÀNG + HÀM CẦU + CHIẾT KHẤU -->
	{#if selectedProduct && selectedEval}
		<!-- 3A. Quản lý các lượt nhập hàng (Phiếu nhập lô) của sản phẩm đang chọn -->
		<Card class="border shadow-none">
			<CardHeader class="border-b px-5 py-3.5">
				<div class="flex flex-wrap items-center justify-between gap-2">
					<div>
						<div class="flex items-center gap-2">
							<Truck class="size-4 text-primary" aria-hidden="true" />
							<CardTitle class="text-sm font-semibold">
								Các lượt nhập hàng (Phiếu nhập) & Dự báo tồn kho · {selectedProduct.name}
							</CardTitle>
						</div>
						<CardDescription class="text-xs">
							Tự động tính giá vốn bình quân gia quyền, dự báo tồn cuối kỳ và xu hướng giá nhập bằng Bình phương tối thiểu
						</CardDescription>
					</div>

					<Button type="button" size="sm" onclick={openAddBatchForm}>
						{#if showAddBatchForm}
							<X class="size-3.5" aria-hidden="true" />
							Đóng biểu mẫu
						{:else}
							<Plus class="size-3.5" aria-hidden="true" />
							Thêm lượt nhập hàng
						{/if}
					</Button>
				</div>
			</CardHeader>

			<CardContent class="space-y-4 p-5">
				<!-- Tóm tắt dự báo tồn kho & giá vốn của SP đang chọn -->
				<div class="grid gap-3 rounded-lg border bg-muted/35 p-3.5 text-xs sm:grid-cols-2 lg:grid-cols-5">
					<div>
						<div class="text-[11px] text-muted-foreground">Tồn đầu + Tổng nhập</div>
						<div class="mt-0.5 tabular-nums font-semibold">
							{formatQuantity(selectedEval.inventory.openingStock)} +
							{formatQuantity(selectedEval.inventory.totalImportedQuantity)} =
							{formatQuantity(selectedEval.inventory.availableStock)} sp
						</div>
					</div>
					<div>
						<div class="text-[11px] text-muted-foreground">Dự báo cuối kỳ (sau bán)</div>
						<div
							class={`mt-0.5 tabular-nums font-semibold ${
								selectedEval.inventory.shortageQuantity > 0 ? 'text-loss' : 'text-profit'
							}`}
						>
							{#if selectedEval.inventory.shortageQuantity > 0}
								Thiếu {formatQuantity(Math.ceil(selectedEval.inventory.shortageQuantity))} sp
							{:else}
								Còn {formatQuantity(Math.round(selectedEval.inventory.projectedEndingStock))} sp
							{/if}
						</div>
					</div>
					<div>
						<div class="text-[11px] text-muted-foreground">Tồn kho bình quân / Đủ hàng</div>
						<div class="mt-0.5 tabular-nums font-semibold">
							{formatQuantity(Math.round(selectedEval.inventory.averageInventory))} sp
							{#if selectedEval.inventory.daysOfCover !== null}
								<span class="font-normal text-muted-foreground">
									(~{Math.round(selectedEval.inventory.daysOfCover)} ngày)
								</span>
							{/if}
						</div>
					</div>
					<div>
						<div class="text-[11px] text-muted-foreground">Giá vốn BQ gia quyền</div>
						<div class="mt-0.5 tabular-nums font-semibold">
							{formatVND(selectedEval.inventory.weightedAverageUnitCost)}/sp
						</div>
					</div>
					<div>
						<div class="text-[11px] text-muted-foreground">Dự báo giá nhập lô tới</div>
						<div class="mt-0.5 flex items-center gap-1 tabular-nums font-semibold">
							{#if selectedEval.inventory.predictedNextImportCost !== null}
								<span>{formatVND(selectedEval.inventory.predictedNextImportCost)}</span>
								{#if (selectedEval.inventory.importCostSlope ?? 0) > 0}
									<TrendingUp class="size-3.5 text-loss" aria-hidden="true" />
								{:else if (selectedEval.inventory.importCostSlope ?? 0) < 0}
									<TrendingDown class="size-3.5 text-profit" aria-hidden="true" />
								{/if}
							{:else}
								<span class="font-normal text-muted-foreground">Cần ≥ 2 lượt nhập</span>
							{/if}
						</div>
					</div>
				</div>

				<!-- Form thêm lượt nhập hàng mới -->
				{#if showAddBatchForm}
					<form
						onsubmit={handleCreateBatch}
						class="space-y-3 rounded-lg border bg-sky-50/50 p-4 dark:bg-sky-500/5"
					>
						<div class="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
							<div>
								<Label for="batch-date" class="text-xs">Ngày nhập</Label>
								<Input
									id="batch-date"
									type="date"
									bind:value={batchDate}
									class="mt-1 h-8 bg-card text-xs"
								/>
							</div>
							<div>
								<Label for="batch-qty" class="text-xs">Số lượng nhập Q (sp) *</Label>
								<Input
									id="batch-qty"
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
								<Label for="batch-cost" class="text-xs">Đơn giá nhập c (VND/sp) *</Label>
								<Input
									id="batch-cost"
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
								<Label for="batch-ship" class="text-xs">Phí vận chuyển lô (VND)</Label>
								<Input
									id="batch-ship"
									type="number"
									inputmode="numeric"
									min="0"
									step="any"
									bind:value={batchShippingFee}
									class="mt-1 h-8 bg-card tabular-nums text-xs"
								/>
							</div>
							<div>
								<Label for="batch-note" class="text-xs">Ghi chú</Label>
								<Input
									id="batch-note"
									type="text"
									placeholder="Xưởng / NCC..."
									bind:value={batchNote}
									class="mt-1 h-8 bg-card text-xs"
								/>
							</div>
						</div>
						<div class="flex justify-end gap-2">
							<Button
								type="button"
								size="sm"
								variant="outline"
								onclick={() => (showAddBatchForm = false)}
							>
								Hủy
							</Button>
							<Button type="submit" size="sm">Lưu lượt nhập hàng</Button>
						</div>
					</form>
				{/if}

				<!-- Bảng danh sách các lượt nhập hàng của SP đang chọn -->
				<div class="overflow-x-auto rounded-lg border">
					<Table>
						<TableHeader class="bg-muted/70">
							<TableRow>
								<TableHead class="w-20 px-2 text-xs">Mã phiếu</TableHead>
								<TableHead class="w-32 px-2 text-xs">Ngày nhập</TableHead>
								<TableHead class="w-28 px-2 text-xs">SL nhập (sp)</TableHead>
								<TableHead class="w-32 px-2 text-xs">Đơn giá nhập (₫)</TableHead>
								<TableHead class="w-32 px-2 text-xs">Phí VC lô (₫)</TableHead>
								<TableHead class="px-2 text-right text-xs">Thành tiền lô</TableHead>
								<TableHead class="w-10 px-2 text-right"></TableHead>
							</TableRow>
						</TableHeader>
						<TableBody>
							{#each selectedProduct.importBatches as batch (batch.id)}
								<TableRow>
									<TableCell class="px-2 font-mono text-xs font-semibold text-primary">
										{batch.code}
									</TableCell>
									<TableCell class="px-2">
										<Input
											type="date"
											aria-label={`Ngày nhập ${batch.code}`}
											bind:value={batch.date}
											class="h-8 text-xs"
										/>
									</TableCell>
									<TableCell class="px-2">
										<Input
											type="number"
											inputmode="numeric"
											aria-label={`Số lượng nhập ${batch.code}`}
											min="1"
											step="1"
											bind:value={batch.quantity}
											class="h-8 tabular-nums text-xs"
										/>
									</TableCell>
									<TableCell class="px-2">
										<Input
											type="number"
											inputmode="numeric"
											aria-label={`Đơn giá nhập ${batch.code}`}
											min="0"
											step="any"
											bind:value={batch.unitCost}
											class="h-8 tabular-nums text-xs"
										/>
									</TableCell>
									<TableCell class="px-2">
										<Input
											type="number"
											inputmode="numeric"
											aria-label={`Phí vận chuyển ${batch.code}`}
											min="0"
											step="any"
											bind:value={batch.shippingFee}
											class="h-8 tabular-nums text-xs"
										/>
									</TableCell>
									<TableCell class="px-2 text-right tabular-nums text-xs font-semibold">
										{formatVND(batch.quantity * batch.unitCost + batch.shippingFee)}
									</TableCell>
									<TableCell class="px-2 text-right">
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
									<TableCell colspan={7} class="py-5 text-center text-xs text-muted-foreground">
										Chưa có lượt nhập hàng nào cho "{selectedProduct.name}". Bấm "+ Thêm lượt nhập hàng"
										để bổ sung nguồn hàng và dự báo xu hướng giá vốn.
									</TableCell>
								</TableRow>
							{/each}
						</TableBody>
					</Table>
				</div>
			</CardContent>
		</Card>

		<!-- 3B. Hàm cầu D(p) & Chiết khấu nội suy -->
		<div class="grid items-start gap-4 lg:grid-cols-2">
			<Card class="border shadow-none">
				<CardHeader class="border-b px-5 py-3.5">
					<div class="flex items-center justify-between gap-2">
						<div>
							<CardTitle class="text-sm font-semibold">
								Hàm cầu x = D(p) · {selectedProduct.name}
							</CardTitle>
							<CardDescription class="text-xs">
								Ước lượng tác động của giá bán lên sức mua bằng Bình phương tối thiểu
							</CardDescription>
						</div>
						<Switch
							id="prod-demand-switch"
							aria-label="Bật hàm cầu cho sản phẩm đang chọn"
							checked={selectedProduct.demandMode === 'fitted'}
							onCheckedChange={(checked) => {
								if (selectedProduct) {
									selectedProduct.demandMode = checked ? 'fitted' : 'fixed';
								}
							}}
						/>
					</div>
				</CardHeader>

				<CardContent class="space-y-4 p-5">
					{#if selectedProduct.demandMode === 'fitted'}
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
										variant={selectedProduct.demandModelType === opt.id ? 'default' : 'outline'}
										onclick={() => {
											if (selectedProduct) {
												selectedProduct.demandModelType = opt.id as
													| 'power'
													| 'linear'
													| 'exponential';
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
										<TableHead class="px-2 text-xs">Giá bán p (VND)</TableHead>
										<TableHead class="px-2 text-xs">Sản lượng x (sp)</TableHead>
										<TableHead class="w-10 px-2 text-right"></TableHead>
									</TableRow>
								</TableHeader>
								<TableBody>
									{#each selectedProduct.demandSamples as sample, idx (idx)}
										<TableRow>
											<TableCell class="px-2 text-xs text-muted-foreground">{idx + 1}</TableCell>
											<TableCell class="px-2">
												<Input
													type="number"
													inputmode="numeric"
													aria-label={`Giá mẫu ${idx + 1}`}
													min="0"
													step="any"
													bind:value={sample.x}
													class="h-8 min-w-24 tabular-nums text-xs"
												/>
											</TableCell>
											<TableCell class="px-2">
												<Input
													type="number"
													inputmode="numeric"
													aria-label={`Sản lượng mẫu ${idx + 1}`}
													min="0"
													step="1"
													bind:value={sample.y}
													class="h-8 min-w-20 tabular-nums text-xs"
												/>
											</TableCell>
											<TableCell class="px-2 text-right">
												<Button
													type="button"
													size="icon-xs"
													variant="ghost"
													disabled={selectedProduct.demandSamples.length <= 2}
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

						{#if selectedEval.demandFitError}
							<Alert variant="destructive">
								<AlertDescription class="text-xs">{selectedEval.demandFitError}</AlertDescription>
							</Alert>
						{:else if selectedEval.demandFit}
							<div class="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-sky-200 bg-sky-50/70 p-3 text-xs dark:border-sky-500/30 dark:bg-sky-500/10">
								<div class="font-mono font-semibold text-foreground">
									{selectedEval.demandFit.equationLabel}
								</div>
								<div class="flex items-center gap-1.5">
									<Badge variant="secondary">
										R² = {formatPercent(selectedEval.demandFit.rSquared * 100, 2)}
									</Badge>
									<Badge variant="outline">
										RMSE = {formatQuantity(selectedEval.demandFit.rmse)} sp
									</Badge>
								</div>
							</div>
						{/if}
					{:else}
						<p class="rounded-lg border border-dashed p-5 text-center text-xs text-muted-foreground">
							Sản phẩm này đang dùng sản lượng cố định ({formatQuantity(selectedProduct.expectedQuantity)} sp/tháng).
							Bật công tắc phía trên để khớp đường cầu D(p) và tìm giá bán tối ưu p*.
						</p>
					{/if}
				</CardContent>
			</Card>

			<Card class="border shadow-none">
				<CardHeader class="border-b px-5 py-3.5">
					<div class="flex items-center justify-between gap-2">
						<div>
							<CardTitle class="text-sm font-semibold">
								Chiết khấu nhập sỉ (Nội suy) · {selectedProduct.name}
							</CardTitle>
							<CardDescription class="text-xs">
								Nội suy đơn giá vốn theo bậc số lượng nhập hàng (ưu tiên thay giá vốn phiếu nhập nếu bật)
							</CardDescription>
						</div>
						<Switch
							id="prod-tier-switch"
							aria-label="Bật bảng giá sỉ nội suy"
							bind:checked={selectedProduct.useTieredWholesale}
						/>
					</div>
				</CardHeader>

				<CardContent class="space-y-4 p-5">
					{#if selectedProduct.useTieredWholesale}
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
										variant={selectedProduct.interpolationMethod === m.id ? 'default' : 'outline'}
										onclick={() => {
											if (selectedProduct) {
												selectedProduct.interpolationMethod = m.id as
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
										<TableHead class="px-2 text-xs">Mốc số lượng (sp)</TableHead>
										<TableHead class="px-2 text-xs">Đơn giá nhập (VND/sp)</TableHead>
										<TableHead class="w-10 px-2 text-right"></TableHead>
									</TableRow>
								</TableHeader>
								<TableBody>
									{#each selectedProduct.wholesaleTiers as tier, idx (idx)}
										<TableRow>
											<TableCell class="px-2">
												<Input
													type="number"
													inputmode="numeric"
													aria-label={`Mốc số lượng ${idx + 1}`}
													min="1"
													step="1"
													bind:value={tier.x}
													class="h-8 min-w-20 tabular-nums text-xs"
												/>
											</TableCell>
											<TableCell class="px-2">
												<Input
													type="number"
													inputmode="numeric"
													aria-label={`Đơn giá bậc ${idx + 1}`}
													min="0"
													step="any"
													bind:value={tier.y}
													class="h-8 min-w-24 tabular-nums text-xs"
												/>
											</TableCell>
											<TableCell class="px-2 text-right">
												<Button
													type="button"
													size="icon-xs"
													variant="ghost"
													disabled={selectedProduct.wholesaleTiers.length <= 2}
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
					{:else}
						<p class="rounded-lg border border-dashed p-5 text-center text-xs text-muted-foreground">
							Đang tính giá vốn theo tồn đầu kỳ & các lượt nhập hàng thực tế ({formatVND(
								selectedEval.inventory.weightedAverageUnitCost
							)}/sp). Bật công tắc nếu muốn dùng bảng chiết khấu nội suy.
						</p>
					{/if}
				</CardContent>
			</Card>
		</div>

		{#if selectedProduct.demandMode === 'fitted'}
			<BreakEvenChart {scenario} {analysis} mode="price" {onApplyOptimalPrice} />
		{/if}
	{/if}
</div>
