<script lang="ts">
	import { Button } from '#lib/components/ui/button/index.js';
	import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '#lib/components/ui/card/index.js';
	import { Input } from '#lib/components/ui/input/index.js';
	import { Label } from '#lib/components/ui/label/index.js';
	import { Slider } from '#lib/components/ui/slider/index.js';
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
		createImportBatch,
		formatQuantity,
		type FinancialScenarioInput
	} from '#lib/finance';
	import { ArrowRight, Plus, Trash2, Truck, X } from '@lucide/svelte';

	interface Props {
		scenario: FinancialScenarioInput;
		onOpenProductDetail: (productId: string) => void;
	}

	let { scenario = $bindable(), onOpenProductDetail }: Props = $props();

	let showAddBatchForm = $state(false);
	let filterProductId = $state('ALL');

	// Form tạo phiếu nhập kho mới
	let draftProductId = $state('');
	let draftDate = $state(new Date().toISOString().slice(0, 10));
	let draftQty = $state(100);
	let draftUnitCost = $state(150_000);
	let draftShipping = $state(250_000);
	let draftNote = $state('');

	let allBatches = $derived(
		scenario.products.flatMap((prod) =>
			prod.importBatches
				.filter(() => filterProductId === 'ALL' || prod.id === filterProductId)
				.map((batch) => ({ prod, batch }))
		)
	);

	function toggleAddBatch() {
		if (!showAddBatchForm && scenario.products.length > 0) {
			const first = scenario.products[0];
			draftProductId = first.id;
			draftUnitCost = first.unitCost;
		}
		showAddBatchForm = !showAddBatchForm;
	}

	function handleCreateBatch(event: SubmitEvent) {
		event.preventDefault();
		const target = scenario.products.find((p) => p.id === draftProductId);
		if (!target) return;
		const totalExisting = scenario.products.reduce((s, p) => s + p.importBatches.length, 0);
		const created = createImportBatch(totalExisting, {
			date: draftDate,
			quantity: Number(draftQty) || 1,
			unitCost: Number(draftUnitCost) || 0,
			shippingFee: Number(draftShipping) || 0,
			note: draftNote
		});
		target.importBatches = [...target.importBatches, created];
		draftNote = '';
		showAddBatchForm = false;
	}

	function handleDeleteBatch(productId: string, batchId: string) {
		const target = scenario.products.find((p) => p.id === productId);
		if (!target) return;
		target.importBatches = target.importBatches.filter((b) => b.id !== batchId);
	}
</script>

<!-- MÀN HÌNH KHO & NHẬP HÀNG (CHỈ ĐỂ NHẬP TỒN ĐẦU, PHIẾU NHẬP KHO & THAM SỐ T, Q, S — KHÔNG HIỆN ANALYTICS) -->
<div class="space-y-4">
	<!-- 1. Bảng nhập Tồn kho đầu kỳ theo từng sản phẩm -->
	<Card class="border shadow-none">
		<CardHeader class="border-b px-5 py-3.5">
			<div class="flex flex-wrap items-center justify-between gap-2">
				<div>
					<CardTitle class="text-sm font-semibold">Tồn kho đầu kỳ theo từng sản phẩm</CardTitle>
					<CardDescription class="text-xs">
						Nhập số lượng tồn đầu kỳ và mở trang chi tiết sản phẩm để quản lý nhập kho sâu hơn
					</CardDescription>
				</div>
				<Button
					type="button"
					size="sm"
					disabled={scenario.products.length === 0}
					onclick={toggleAddBatch}
				>
					{#if showAddBatchForm}
						<X class="size-3.5" aria-hidden="true" />
						Đóng biểu mẫu
					{:else}
						<Plus class="size-3.5" aria-hidden="true" />
						Tạo phiếu nhập kho
					{/if}
				</Button>
			</div>
		</CardHeader>

		{#if showAddBatchForm && scenario.products.length > 0}
			<form
				onsubmit={handleCreateBatch}
				class="space-y-3 border-b bg-sky-50/50 p-5 dark:bg-sky-500/5"
			>
				<h2 class="text-xs font-semibold text-foreground">Tạo phiếu nhập kho mới</h2>
				<div class="grid gap-3 sm:grid-cols-2 lg:grid-cols-6">
					<div class="lg:col-span-2">
						<Label for="wh-batch-prod" class="text-xs">Sản phẩm nhập *</Label>
						<select
							id="wh-batch-prod"
							required
							bind:value={draftProductId}
							onchange={() => {
								const found = scenario.products.find((p) => p.id === draftProductId);
								if (found) draftUnitCost = found.unitCost;
							}}
							class="mt-1 flex h-8 w-full rounded-md border border-input bg-card px-2 text-xs"
						>
							{#each scenario.products as prod (prod.id)}
								<option value={prod.id}>{prod.sku} · {prod.name}</option>
							{/each}
						</select>
					</div>

					<div>
						<Label for="wh-batch-date" class="text-xs">Ngày nhập</Label>
						<Input
							id="wh-batch-date"
							type="date"
							bind:value={draftDate}
							class="mt-1 h-8 bg-card text-xs"
						/>
					</div>

					<div>
						<Label for="wh-batch-qty" class="text-xs">Số lượng nhập *</Label>
						<Input
							id="wh-batch-qty"
							type="number"
							inputmode="numeric"
							required
							min="1"
							step="1"
							bind:value={draftQty}
							class="mt-1 h-8 bg-card tabular-nums text-xs"
						/>
					</div>

					<div>
						<Label for="wh-batch-cost" class="text-xs">Đơn giá nhập (₫) *</Label>
						<Input
							id="wh-batch-cost"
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
						<Label for="wh-batch-ship" class="text-xs">Phí VC lô (₫)</Label>
						<Input
							id="wh-batch-ship"
							type="number"
							inputmode="numeric"
							min="0"
							step="any"
							bind:value={draftShipping}
							class="mt-1 h-8 bg-card tabular-nums text-xs"
						/>
					</div>
				</div>

				<div class="flex flex-wrap items-center justify-between gap-3">
					<Input
						type="text"
						aria-label="Ghi chú phiếu nhập kho"
						placeholder="Ghi chú nhà cung cấp / lô hàng..."
						bind:value={draftNote}
						class="h-8 max-w-md bg-card text-xs"
					/>
					<div class="flex gap-2">
						<Button
							type="button"
							size="sm"
							variant="outline"
							onclick={() => (showAddBatchForm = false)}
						>
							Hủy
						</Button>
						<Button type="submit" size="sm">Lưu phiếu nhập</Button>
					</div>
				</div>
			</form>
		{/if}

		<CardContent class="p-0">
			<div class="overflow-x-auto">
				<Table class="min-w-[680px]">
					<TableHeader class="bg-muted/70">
						<TableRow>
							<TableHead class="px-4 text-xs">Mã SKU</TableHead>
							<TableHead class="px-4 text-xs">Tên sản phẩm</TableHead>
							<TableHead class="w-36 px-4 text-xs">Tồn đầu kỳ (sp)</TableHead>
							<TableHead class="w-36 px-4 text-xs">Số lượt nhập</TableHead>
							<TableHead class="w-36 px-4 text-xs">Tổng SL nhập</TableHead>
							<TableHead class="w-32 px-4 text-right text-xs">Thao tác</TableHead>
						</TableRow>
					</TableHeader>
					<TableBody>
						{#each scenario.products as prod (prod.id)}
							<TableRow>
								<TableCell class="px-4 font-mono text-xs text-muted-foreground">
									{prod.sku}
								</TableCell>
								<TableCell class="px-4 text-xs font-semibold text-foreground">
									{prod.name}
								</TableCell>
								<TableCell class="px-4">
									<Input
										type="number"
										inputmode="numeric"
										aria-label={`Tồn đầu kỳ ${prod.name}`}
										min="0"
										step="1"
										bind:value={prod.stockQuantity}
										class="h-8 w-28 tabular-nums text-xs"
									/>
								</TableCell>
								<TableCell class="px-4 tabular-nums text-xs">
									{prod.importBatches.length} lượt
								</TableCell>
								<TableCell class="px-4 tabular-nums text-xs font-medium">
									+{formatQuantity(prod.importBatches.reduce((s, b) => s + b.quantity, 0))} sp
								</TableCell>
								<TableCell class="px-4 text-right">
									<Button
										type="button"
										size="xs"
										variant="outline"
										onclick={() => onOpenProductDetail(prod.id)}
									>
										Chi tiết SP
										<ArrowRight class="size-3" aria-hidden="true" />
									</Button>
								</TableCell>
							</TableRow>
						{:else}
							<TableRow>
								<TableCell colspan={6} class="py-10 text-center text-xs text-muted-foreground">
									Chưa có sản phẩm nào. Hãy thêm sản phẩm ở trang Danh sách sản phẩm trước khi nhập kho.
								</TableCell>
							</TableRow>
						{/each}
					</TableBody>
				</Table>
			</div>
		</CardContent>
	</Card>

	<!-- 2. Danh sách tất cả phiếu nhập kho đã ghi nhận -->
	<Card class="border shadow-none">
		<CardHeader class="border-b px-5 py-3.5">
			<div class="flex flex-wrap items-center justify-between gap-2">
				<div class="flex items-center gap-2">
					<Truck class="size-4 text-primary" aria-hidden="true" />
					<div>
						<CardTitle class="text-sm font-semibold">
							Danh sách phiếu nhập kho ({allBatches.length} lượt)
						</CardTitle>
						<CardDescription class="text-xs">
							Chỉnh sửa trực tiếp ngày nhập, số lượng, đơn giá nhập và phí vận chuyển từng lô
						</CardDescription>
					</div>
				</div>

				{#if scenario.products.length > 0}
					<select
						aria-label="Lọc phiếu nhập theo sản phẩm"
						bind:value={filterProductId}
						class="h-8 rounded-md border border-input bg-card px-2.5 text-xs"
					>
						<option value="ALL">Tất cả sản phẩm</option>
						{#each scenario.products as prod (prod.id)}
							<option value={prod.id}>{prod.sku} · {prod.name}</option>
						{/each}
					</select>
				{/if}
			</div>
		</CardHeader>

		<CardContent class="p-0">
			<div class="overflow-x-auto">
				<Table class="min-w-[820px]">
					<TableHeader class="bg-muted/70">
						<TableRow>
							<TableHead class="w-24 px-3 text-xs">Mã phiếu</TableHead>
							<TableHead class="min-w-44 px-3 text-xs">Sản phẩm</TableHead>
							<TableHead class="w-36 px-3 text-xs">Ngày nhập</TableHead>
							<TableHead class="w-28 px-3 text-xs">SL nhập (sp)</TableHead>
							<TableHead class="w-32 px-3 text-xs">Đơn giá (₫)</TableHead>
							<TableHead class="w-32 px-3 text-xs">Phí VC (₫)</TableHead>
							<TableHead class="w-12 px-3 text-right"></TableHead>
						</TableRow>
					</TableHeader>
					<TableBody>
						{#each allBatches as row (row.batch.id)}
							<TableRow>
								<TableCell class="px-3 font-mono text-xs font-semibold text-primary">
									{row.batch.code}
								</TableCell>
								<TableCell class="px-3 text-xs font-medium">
									{row.prod.name}
									<div class="font-mono text-[10px] text-muted-foreground">{row.prod.sku}</div>
								</TableCell>
								<TableCell class="px-3">
									<Input
										type="date"
										aria-label={`Ngày nhập ${row.batch.code}`}
										bind:value={row.batch.date}
										class="h-8 text-xs"
									/>
								</TableCell>
								<TableCell class="px-3">
									<Input
										type="number"
										inputmode="numeric"
										aria-label={`Số lượng ${row.batch.code}`}
										min="1"
										step="1"
										bind:value={row.batch.quantity}
										class="h-8 tabular-nums text-xs"
									/>
								</TableCell>
								<TableCell class="px-3">
									<Input
										type="number"
										inputmode="numeric"
										aria-label={`Đơn giá ${row.batch.code}`}
										min="0"
										step="any"
										bind:value={row.batch.unitCost}
										class="h-8 tabular-nums text-xs"
									/>
								</TableCell>
								<TableCell class="px-3">
									<Input
										type="number"
										inputmode="numeric"
										aria-label={`Phí vận chuyển ${row.batch.code}`}
										min="0"
										step="any"
										bind:value={row.batch.shippingFee}
										class="h-8 tabular-nums text-xs"
									/>
								</TableCell>
								<TableCell class="px-3 text-right">
									<Button
										type="button"
										size="icon-xs"
										variant="ghost"
										aria-label={`Xóa phiếu nhập ${row.batch.code}`}
										onclick={() => handleDeleteBatch(row.prod.id, row.batch.id)}
									>
										<Trash2 class="size-3.5 text-muted-foreground" aria-hidden="true" />
									</Button>
								</TableCell>
							</TableRow>
						{:else}
							<TableRow>
								<TableCell colspan={7} class="py-8 text-center text-xs text-muted-foreground">
									Chưa có phiếu nhập kho nào. Bấm "+ Tạo phiếu nhập kho" để ghi nhận lượt nhập hàng.
								</TableCell>
							</TableRow>
						{/each}
					</TableBody>
				</Table>
			</div>
		</CardContent>
	</Card>

	<!-- 3. Nhập tham số điều chỉnh (T, Q, S) & Biên độ sai số đầu vào -->
	<div class="grid items-start gap-4 lg:grid-cols-2">
		<Card class="border shadow-none">
			<CardHeader class="border-b px-5 py-3.5">
				<div class="flex items-center justify-between gap-2">
					<div>
						<CardTitle class="text-sm font-semibold">Yếu tố điều chỉnh mặc định (T, Q, S)</CardTitle>
						<CardDescription class="text-xs">
							Dùng khi chưa nhập phiếu nhập cụ thể, và điều chỉnh quy mô chi phí cố định
						</CardDescription>
					</div>
					<Switch
						id="inv-adj-switch"
						aria-label="Bật yếu tố điều chỉnh T, Q, S"
						bind:checked={scenario.adjustments.enabled}
					/>
				</div>
			</CardHeader>

			<CardContent class="space-y-4 p-5">
				{#if scenario.adjustments.enabled}
					<div class="space-y-2">
						<div class="flex items-center justify-between gap-3">
							<Label for="inv-t" class="text-xs font-medium">1. Chu kỳ nhập mặc định T (ngày)</Label>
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
						<Slider type="single" min={1} max={60} step={1} bind:value={scenario.adjustments.importCycleDays} />
					</div>

					<div class="space-y-2">
						<div class="flex items-center justify-between gap-3">
							<Label for="inv-q" class="text-xs font-medium">2. Quy mô lô nhập mặc định Q (sp)</Label>
							<Input
								id="inv-q"
								type="number"
								inputmode="numeric"
								min="10"
								step="1"
								bind:value={scenario.adjustments.batchQuantity}
								class="h-8 w-24 tabular-nums text-right text-xs"
							/>
						</div>
						<Slider type="single" min={20} max={2000} step={10} bind:value={scenario.adjustments.batchQuantity} />
					</div>

					<div class="space-y-2">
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
						<Slider type="single" min={0.5} max={4} step={0.25} bind:value={scenario.adjustments.operationScale} />
					</div>
				{:else}
					<div class="rounded-lg border border-dashed p-5 text-center text-xs text-muted-foreground">
						Đang tắt yếu tố điều chỉnh (quy mô S = 1.0x).
					</div>
				{/if}
			</CardContent>
		</Card>

		<Card class="border shadow-none">
			<CardHeader class="border-b px-5 py-3.5">
				<CardTitle class="text-sm font-semibold">Biên độ sai số đầu vào (±%)</CardTitle>
				<CardDescription class="text-xs">
					Khai báo mức dao động dự kiến để trang Báo cáo tính vùng sai số truyền lan
				</CardDescription>
			</CardHeader>
			<CardContent class="grid gap-4 p-5 sm:grid-cols-2">
				<div>
					<Label for="unc-p" class="text-xs">Sai số giá bán (±%)</Label>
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
					<Label for="unc-x" class="text-xs">Sai số sản lượng (±%)</Label>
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
					<Label for="unc-a" class="text-xs">Biến động giá nhập (±%)</Label>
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
			</CardContent>
		</Card>
	</div>
</div>
