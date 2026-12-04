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
		createProductItem,
		formatPercent,
		formatQuantity,
		formatVND,
		type FinancialAnalysisResult,
		type FinancialScenarioInput
	} from '#lib/finance';
	import { Package, Plus, Search, SlidersHorizontal, Trash2, X } from '@lucide/svelte';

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

	// State form thêm sản phẩm mới
	let draftSku = $state('');
	let draftName = $state('');
	let draftCategory = $state('');
	let draftPrice = $state(250_000);
	let draftUnitCost = $state(130_000);
	let draftQty = $state(100);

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
			expectedQuantity: Number(draftQty) || 50
		});
		scenario.products = [...scenario.products, created];
		scenario.selectedProductId = created.id;
		draftSku = '';
		draftName = '';
		draftCategory = '';
		draftPrice = 250_000;
		draftUnitCost = 130_000;
		draftQty = 100;
		showAddForm = false;
	}

	function handleDeleteProduct(id: string) {
		if (scenario.products.length <= 1) return;
		scenario.products = scenario.products.filter((p) => p.id !== id);
		if (scenario.selectedProductId === id) {
			scenario.selectedProductId = scenario.products[0]?.id ?? '';
		}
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
	<!-- 1. Thanh KPI tóm tắt Danh sách sản phẩm -->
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
					<div class="text-xs text-muted-foreground">Tổng sản lượng dự kiến</div>
					<div class="mt-1 tabular-nums text-lg font-bold">
						{formatQuantity(Math.round(analysis.effectiveQuantity))}
						<span class="text-xs font-normal text-muted-foreground">sp / tháng</span>
					</div>
				</div>
				<div class="p-4">
					<div class="text-xs text-muted-foreground">Tổng doanh thu danh mục (R)</div>
					<div class="mt-1 tabular-nums text-lg font-bold text-primary">
						{formatVND(analysis.revenue)}
					</div>
				</div>
				<div class="p-4">
					<div class="text-xs text-muted-foreground">Tổng giá vốn nhập hàng (COGS)</div>
					<div class="mt-1 tabular-nums text-lg font-bold">
						{formatVND(analysis.costs.productsCogs)}
					</div>
				</div>
			</div>
		</CardContent>
	</Card>

	<!-- 2. Bảng Danh sách sản phẩm (Sapo Product List Screen) -->
	<Card class="border shadow-none">
		<!-- Sapo Status Tabs + Primary Add Button -->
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

		<!-- Biểu mẫu Thêm sản phẩm mới -->
		{#if showAddForm}
			<form
				onsubmit={handleCreateProduct}
				class="space-y-3 border-b bg-sky-50/50 p-5 dark:bg-sky-500/5"
			>
				<div class="flex items-center justify-between">
					<h2 class="text-xs font-semibold text-foreground">Thêm sản phẩm mới vào danh mục</h2>
					<span class="text-[11px] text-muted-foreground">
						Tự động cộng vào Doanh thu R và Giá vốn Nhóm A
					</span>
				</div>
				<div class="grid gap-3 sm:grid-cols-2 lg:grid-cols-6">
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
							placeholder="Ví dụ: Áo khoác"
							bind:value={draftCategory}
							class="mt-1 h-8 bg-card text-xs"
						/>
					</div>
					<div>
						<Label for="new-price" class="text-xs">Giá bán p (VND) *</Label>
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
						<Label for="new-cost" class="text-xs">Giá vốn c (VND) *</Label>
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
				</div>

				<div class="flex flex-wrap items-end justify-between gap-3">
					<div class="w-48">
						<Label for="new-qty" class="text-xs">Sản lượng dự kiến x (sp/tháng)</Label>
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

		<!-- Sapo Search & Category Filter Toolbar -->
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
		</search>

		<!-- Sapo Product Table -->
		<div class="overflow-x-auto">
			<Table>
				<TableHeader class="bg-muted/70">
					<TableRow>
						<TableHead class="w-16 text-xs">Bán</TableHead>
						<TableHead class="min-w-52 text-xs">Sản phẩm</TableHead>
						<TableHead class="w-32 text-xs">Giá bán p (VND)</TableHead>
						<TableHead class="w-32 text-xs">Giá vốn c (VND)</TableHead>
						<TableHead class="w-28 text-xs">Sản lượng x</TableHead>
						<TableHead class="text-right text-xs">Doanh thu</TableHead>
						<TableHead class="text-right text-xs">Lãi gộp · Hòa vốn xᵢ*</TableHead>
						<TableHead class="w-28 text-right text-xs">Thao tác</TableHead>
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
							<TableCell>
								<Switch
									aria-label={`Bật hoặc tắt kinh doanh ${prod.name}`}
									bind:checked={prod.active}
								/>
							</TableCell>

							<TableCell>
								<div class="flex items-start gap-2.5">
									<div
										class="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-md border bg-muted/60 text-muted-foreground"
									>
										<Package class="size-4" aria-hidden="true" />
									</div>
									<div class="min-w-0">
										<button
											type="button"
											onclick={() => (scenario.selectedProductId = prod.id)}
											class="text-left text-xs font-semibold text-primary hover:underline"
										>
											{prod.name}
										</button>
										<div class="mt-0.5 flex flex-wrap items-center gap-1.5 text-[11px] text-muted-foreground">
											<span class="font-mono">{prod.sku}</span>
											<span>·</span>
											<span>{prod.category}</span>
											{#if prod.demandMode === 'fitted'}
												<Badge variant="secondary" class="h-4 px-1 text-[10px]">D(p)</Badge>
											{/if}
											{#if prod.useTieredWholesale}
												<Badge variant="outline" class="h-4 px-1 text-[10px]">Nội suy</Badge>
											{/if}
										</div>
									</div>
								</div>
							</TableCell>

							<TableCell>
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

							<TableCell>
								{#if prod.useTieredWholesale}
									<div class="space-y-0.5">
										<div class="tabular-nums text-xs font-medium">
											{formatVND(ev?.effectiveUnitCost ?? prod.unitCost)}
										</div>
										<div class="text-[10px] text-primary">Từ bảng giá sỉ</div>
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

							<TableCell>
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

							<TableCell class="text-right tabular-nums text-xs font-semibold">
								{formatVND(ev?.revenue ?? 0)}
								<div class="text-[10px] font-normal text-muted-foreground">
									{formatPercent(ev?.revenueSharePercent ?? 0, 1)} tỷ trọng
								</div>
							</TableCell>

							<TableCell class="text-right tabular-nums text-xs">
								<div class="font-medium text-profit">
									{formatPercent(ev?.grossMarginPercent ?? 0, 1)} lãi gộp
								</div>
								<div class="text-[11px] text-muted-foreground">
									xᵢ* = {ev?.breakEvenQuantity !== null && ev?.breakEvenQuantity !== undefined
										? `${formatQuantity(Math.ceil(ev.breakEvenQuantity))} sp`
										: '—'}
								</div>
							</TableCell>

							<TableCell class="text-right">
								<div class="inline-flex items-center gap-1">
									<Button
										type="button"
										size="xs"
										variant={isSelected ? 'default' : 'outline'}
										onclick={() => (scenario.selectedProductId = prod.id)}
										title="Cấu hình hàm cầu D(p) và chiết khấu nhập sỉ"
									>
										<SlidersHorizontal class="size-3" aria-hidden="true" />
										<span class="hidden sm:inline">Cấu hình</span>
									</Button>
									<Button
										type="button"
										size="icon-xs"
										variant="ghost"
										disabled={scenario.products.length <= 1}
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
							<TableCell colspan={8} class="py-8 text-center text-xs text-muted-foreground">
								Không tìm thấy sản phẩm phù hợp với bộ lọc hiện tại.
							</TableCell>
						</TableRow>
					{/each}
				</TableBody>
			</Table>
		</div>
	</Card>

	<!-- 3. Cấu hình nâng cao (Hàm cầu D(p) & Chiết khấu nội suy) cho sản phẩm đang chọn -->
	{#if selectedProduct}
		<div class="grid items-start gap-4 lg:grid-cols-2">
			<!-- Hàm cầu x = D(p) của sản phẩm đang chọn -->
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

						{#if selectedEval?.demandFitError}
							<Alert variant="destructive">
								<AlertDescription class="text-xs">{selectedEval.demandFitError}</AlertDescription>
							</Alert>
						{:else if selectedEval?.demandFit}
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

			<!-- Bảng giá chiết khấu nhập sỉ (Nội suy) của sản phẩm đang chọn -->
			<Card class="border shadow-none">
				<CardHeader class="border-b px-5 py-3.5">
					<div class="flex items-center justify-between gap-2">
						<div>
							<CardTitle class="text-sm font-semibold">
								Chiết khấu nhập sỉ (Nội suy) · {selectedProduct.name}
							</CardTitle>
							<CardDescription class="text-xs">
								Nội suy đơn giá vốn theo bậc số lượng nhập hàng (Cubic Spline / Tuyến tính / Newton)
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
													step="50"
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
													step="2000"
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
							Đang dùng đơn giá vốn cố định ({formatVND(selectedProduct.unitCost)}/sp). Bật công tắc
							phía trên để nội suy giá nhập chiết khấu khi nhập lô lớn.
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
