<script lang="ts">
	import { Badge } from '#lib/components/ui/badge/index.js';
	import { Button } from '#lib/components/ui/button/index.js';
	import { Card } from '#lib/components/ui/card/index.js';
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
		buildDemandModel,
		createProductItem,
		formatQuantity,
		type FinancialScenarioInput,
		type ProductItem
	} from '#lib/finance';
	import { ArrowRight, Package, Plus, Search, Trash2, X } from '@lucide/svelte';

	interface Props {
		scenario: FinancialScenarioInput;
		onOpenProductDetail: (productId: string) => void;
	}

	let { scenario = $bindable(), onOpenProductDetail }: Props = $props();

	/** Sản phẩm có ≥ 2 mốc bán hàng → sản lượng tự nội suy Spline D(p) (khóa bật) */
	function hasDemandSpline(prod: ProductItem): boolean {
		return buildDemandModel(prod).spline !== null;
	}

	function splineQuantity(prod: ProductItem): number {
		return Math.round(buildDemandModel(prod).quantityAtPrice(prod.price));
	}

	let searchQuery = $state('');
	let statusFilter: 'all' | 'active' | 'inactive' = $state('all');
	let categoryFilter = $state('all');
	let showAddForm = $state(false);

	// Biểu mẫu thêm sản phẩm mới
	let draftSku = $state('');
	let draftName = $state('');
	let draftCategory = $state('');
	let draftPrice = $state(250_000);
	let draftUnitCost = $state(130_000);
	let draftStock = $state(50);
	let draftQty = $state(100);

	let activeCount = $derived(scenario.products.filter((p) => p.active).length);

	let categories = $derived(
		Array.from(new Set(scenario.products.map((p) => p.category).filter(Boolean)))
	);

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
</script>

<!-- MÀN HÌNH DANH SÁCH SẢN PHẨM (CHỈ ĐỂ NHẬP & QUẢN LÝ DANH MỤC, KHÔNG HIỆN ANALYTICS) -->
<Card class="border shadow-none">
	<div class="flex flex-wrap items-center justify-between gap-3 border-b px-5 pt-3">
		<div class="flex flex-wrap items-center gap-1" role="tablist" aria-label="Lọc trạng thái sản phẩm">
			{#each [
				{ id: 'all', label: `Tất cả sản phẩm (${scenario.products.length})` },
				{ id: 'active', label: `Đang bán (${activeCount})` },
				{ id: 'inactive', label: `Tạm ngừng (${scenario.products.length - activeCount})` }
			] as tab (tab.id)}
				<button
					type="button"
					role="tab"
					aria-selected={statusFilter === tab.id}
					onclick={() => (statusFilter = tab.id as 'all' | 'active' | 'inactive')}
					class={`whitespace-nowrap border-b-2 px-3 pb-2.5 text-xs font-medium transition-colors ${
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

	<!-- Biểu mẫu thêm sản phẩm mới -->
	{#if showAddForm}
		<form
			onsubmit={handleCreateProduct}
			class="space-y-3 border-b bg-sky-50/50 p-5 dark:bg-sky-500/5"
		>
			<div class="flex flex-wrap items-center justify-between gap-2">
				<h2 class="text-xs font-semibold text-foreground">Thêm sản phẩm mới</h2>
				<span class="text-[11px] text-muted-foreground">
					Sau khi lưu, bấm vào tên sản phẩm để quản lý phiếu nhập kho, chi phí riêng và phân tích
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
					<Label for="new-price" class="text-xs">Giá bán (₫) *</Label>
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
					<Label for="new-cost" class="text-xs">Giá vốn chuẩn (₫) *</Label>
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
					<Label for="new-qty" class="text-xs">Sản lượng bán dự kiến (sp/tháng) *</Label>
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

	<!-- Thanh tìm kiếm & lọc danh mục -->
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

	<!-- Bảng nhập liệu Danh sách sản phẩm -->
	<div class="overflow-x-auto">
		<Table class="min-w-[820px]">
			<TableHeader class="bg-muted/70">
				<TableRow>
					<TableHead class="w-14 px-3 text-xs">Bán</TableHead>
					<TableHead class="min-w-56 px-3 text-xs">Sản phẩm (SKU · Loại)</TableHead>
					<TableHead class="w-32 px-3 text-xs">Giá bán p (₫)</TableHead>
					<TableHead class="w-32 px-3 text-xs">Giá vốn c (₫)</TableHead>
					<TableHead class="w-24 px-3 text-xs">Tồn đầu</TableHead>
					<TableHead class="w-28 px-3 text-xs">Bán dự kiến</TableHead>
					<TableHead class="w-28 px-3 text-xs">Lượt nhập</TableHead>
					<TableHead class="w-32 px-3 text-right text-xs">Thao tác</TableHead>
				</TableRow>
			</TableHeader>
			<TableBody>
				{#each filteredProducts as prod (prod.id)}
					<TableRow class={!prod.active ? 'opacity-55' : ''}>
						<TableCell class="px-3">
							<Switch
								aria-label={`Bật hoặc tắt kinh doanh ${prod.name}`}
								bind:checked={prod.active}
							/>
						</TableCell>

						<TableCell class="px-3">
							<div class="flex items-start gap-2.5">
								<div
									class="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-md border bg-muted/60 text-muted-foreground"
								>
									<Package class="size-4" aria-hidden="true" />
								</div>
								<div class="min-w-0">
									<button
										type="button"
										onclick={() => onOpenProductDetail(prod.id)}
										class="text-left text-xs font-semibold text-primary hover:underline"
									>
										{prod.name}
									</button>
									<div class="mt-0.5 flex flex-wrap items-center gap-1.5 text-[11px] text-muted-foreground">
										<span class="font-mono">{prod.sku}</span>
										<span>·</span>
										<span>{prod.category}</span>
										{#if hasDemandSpline(prod)}
											<Badge variant="secondary" class="h-4 px-1 text-[10px]">Spline D(p)</Badge>
										{/if}
									</div>
								</div>
							</div>
						</TableCell>

						<TableCell class="px-3">
							<Input
								type="number"
								inputmode="numeric"
								aria-label={`Giá bán ${prod.name}`}
								min="0"
								step="any"
								bind:value={prod.price}
								class="h-8 min-w-28 tabular-nums text-xs font-medium"
							/>
						</TableCell>

						<TableCell class="px-3">
							<Input
								type="number"
								inputmode="numeric"
								aria-label={`Giá vốn chuẩn ${prod.name}`}
								min="0"
								step="any"
								bind:value={prod.unitCost}
								class="h-8 min-w-28 tabular-nums text-xs"
							/>
						</TableCell>

						<TableCell class="px-3">
							<Input
								type="number"
								inputmode="numeric"
								aria-label={`Tồn kho đầu kỳ ${prod.name}`}
								min="0"
								step="1"
								bind:value={prod.stockQuantity}
								class="h-8 min-w-20 tabular-nums text-xs"
							/>
						</TableCell>

						<TableCell class="px-3">
							<Input
								type="number"
								inputmode="numeric"
								aria-label={`Sản lượng bán dự kiến ${prod.name}`}
								min="0"
								step="1"
								disabled={hasDemandSpline(prod)}
								title={hasDemandSpline(prod) ? 'Sản lượng được nội suy spline từ mốc bán hàng D(p)' : undefined}
								value={hasDemandSpline(prod) ? splineQuantity(prod) : prod.expectedQuantity}
								oninput={(e) => {
									const v = Number((e.currentTarget as HTMLInputElement).value);
									if (Number.isFinite(v)) prod.expectedQuantity = v;
								}}
								class="h-8 min-w-20 tabular-nums text-xs"
							/>
						</TableCell>

						<TableCell class="px-3 text-xs text-muted-foreground">
							<span class="tabular-nums font-medium text-foreground">{prod.importBatches.length}</span> lượt
							{#if prod.importBatches.length > 0}
								<div class="text-[10px]">
									+{formatQuantity(prod.importBatches.reduce((s, b) => s + b.quantity, 0))} sp
								</div>
							{/if}
						</TableCell>

						<TableCell class="px-3 text-right">
							<div class="inline-flex items-center gap-1">
								<Button
									type="button"
									size="xs"
									variant="outline"
									onclick={() => onOpenProductDetail(prod.id)}
								>
									Chi tiết
									<ArrowRight class="size-3" aria-hidden="true" />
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
						<TableCell colspan={8} class="py-12 text-center">
							<div class="space-y-2.5">
								<p class="text-xs font-medium text-foreground">
									{scenario.products.length === 0
										? 'Danh sách sản phẩm đang trống. Bấm "+ Thêm sản phẩm" để nhập mặt hàng đầu tiên.'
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
