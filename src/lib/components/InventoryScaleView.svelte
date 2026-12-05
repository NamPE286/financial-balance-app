<script lang="ts">
	import { Badge } from '#lib/components/ui/badge/index.js';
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
	import {
		ArrowRight,
		ChevronLeft,
		ChevronRight,
		Plus,
		SlidersHorizontal,
		Trash2,
		Truck,
		X
	} from '@lucide/svelte';

	interface Props {
		scenario: FinancialScenarioInput;
		onOpenProductDetail: (productId: string) => void;
	}

	let { scenario = $bindable(), onOpenProductDetail }: Props = $props();

	let showAddBatchForm = $state(false);
	let filterProductId = $state('ALL');
	/** ID sản phẩm đang mở menu điều chỉnh T, Q, S trong trang Kho */
	let editingAdjustmentId: string | null = $state(null);

	// Phân trang danh sách phiếu nhập kho (60–100 lượt nhập)
	const PAGE_SIZE = 15;
	let batchPage = $state(1);

	// Form tạo phiếu nhập kho mới
	let draftProductId = $state('');
	let draftDate = $state(new Date().toISOString().slice(0, 10));
	let draftQty = $state(100);
	let draftUnitCost = $state(150_000);
	let draftShipping = $state(100_000);
	let draftNote = $state('');

	let allBatches = $derived(
		scenario.products.flatMap((prod) =>
			prod.importBatches
				.filter(() => filterProductId === 'ALL' || prod.id === filterProductId)
				.map((batch) => ({ prod, batch }))
		)
	);

	let totalBatchPages = $derived(Math.max(1, Math.ceil(allBatches.length / PAGE_SIZE)));
	let safeBatchPage = $derived(Math.min(batchPage, totalBatchPages));
	let pagedBatches = $derived(
		allBatches.slice((safeBatchPage - 1) * PAGE_SIZE, safeBatchPage * PAGE_SIZE)
	);

	function toggleItemAdjustmentMenu(productId: string) {
		editingAdjustmentId = editingAdjustmentId === productId ? null : productId;
	}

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
		target.importBatches = [created, ...target.importBatches];
		draftNote = '';
		batchPage = 1;
		showAddBatchForm = false;
	}

	function handleDeleteBatch(productId: string, batchId: string) {
		const target = scenario.products.find((p) => p.id === productId);
		if (!target) return;
		target.importBatches = target.importBatches.filter((b) => b.id !== batchId);
	}
</script>

<!-- MÀN HÌNH KHO & NHẬP HÀNG (THUẦN NHẬP LIỆU: TỒN ĐẦU + MENU CHỈNH T/Q/S TỪNG SP + PHIẾU NHẬP KHO) -->
<div class="space-y-4">
	<!-- 1. Tồn kho đầu kỳ & Menu điều chỉnh T, Q, S theo từng sản phẩm -->
	<Card class="border shadow-none">
		<CardHeader class="border-b px-5 py-3.5">
			<div class="flex flex-wrap items-center justify-between gap-2">
				<div>
					<CardTitle class="text-sm font-semibold">
						Tồn kho đầu kỳ & Điều chỉnh (T, Q, S) theo từng sản phẩm
					</CardTitle>
					<CardDescription class="text-xs">
						Nhập tồn đầu kỳ và bấm nút "T, Q, S" ở mỗi sản phẩm để cấu hình chu kỳ nhập, lô nhập và quy mô riêng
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
				<Table class="w-full">
					<TableHeader class="bg-muted/70">
						<TableRow>
							<TableHead class="px-2.5 text-xs">Sản phẩm</TableHead>
							<TableHead class="w-24 px-2.5 text-xs">Tồn đầu</TableHead>
							<TableHead class="w-28 px-2.5 text-xs">Lượt nhập</TableHead>
							<TableHead class="px-2.5 text-xs">T · Q · S</TableHead>
							<TableHead class="w-36 px-2.5 text-right text-xs">Thao tác</TableHead>
						</TableRow>
					</TableHeader>
					<TableBody>
						{#each scenario.products as prod (prod.id)}
							{@const isMenuOpen = editingAdjustmentId === prod.id}
							<TableRow class={isMenuOpen ? 'bg-sky-50/50 dark:bg-sky-500/10' : ''}>
								<TableCell class="px-2.5">
									<div class="text-xs font-semibold text-foreground">{prod.name}</div>
									<div class="font-mono text-[10px] text-muted-foreground">{prod.sku}</div>
								</TableCell>
								<TableCell class="px-2.5">
									<Input
										type="number"
										inputmode="numeric"
										aria-label={`Tồn đầu kỳ ${prod.name}`}
										min="0"
										step="1"
										bind:value={prod.stockQuantity}
										class="h-8 w-20 tabular-nums text-xs"
									/>
								</TableCell>
								<TableCell class="px-2.5 tabular-nums text-xs">
									<div class="font-medium">{prod.importBatches.length} lượt</div>
									<div class="text-[10px] text-muted-foreground">
										+{formatQuantity(prod.importBatches.reduce((s, b) => s + b.quantity, 0))} sp
									</div>
								</TableCell>
								<TableCell class="px-2.5 text-xs">
									{#if prod.adjustments.enabled}
										<div class="flex flex-wrap items-center gap-1 font-mono text-[10px]">
											<Badge variant="outline" class="h-5 px-1.5">T={prod.adjustments.importCycleDays}d</Badge>
											<Badge variant="outline" class="h-5 px-1.5">Q={prod.adjustments.batchQuantity}</Badge>
											<Badge variant="outline" class="h-5 px-1.5">S={prod.adjustments.operationScale}x</Badge>
										</div>
									{:else}
										<span class="text-muted-foreground">Tắt</span>
									{/if}
								</TableCell>
								<TableCell class="px-2.5 text-right">
									<div class="inline-flex items-center gap-1">
										<Button
											type="button"
											size="xs"
											variant={isMenuOpen ? 'default' : 'secondary'}
											aria-expanded={isMenuOpen}
											onclick={() => toggleItemAdjustmentMenu(prod.id)}
										>
											<SlidersHorizontal class="size-3" aria-hidden="true" />
											T, Q, S
										</Button>
										<Button
											type="button"
											size="xs"
											variant="outline"
											onclick={() => onOpenProductDetail(prod.id)}
										>
											Chi tiết
											<ArrowRight class="size-3" aria-hidden="true" />
										</Button>
									</div>
								</TableCell>
							</TableRow>

							<!-- Menu chỉnh yếu tố điều chỉnh T, Q, S riêng cho sản phẩm này -->
							{#if isMenuOpen}
								<TableRow class="bg-muted/30">
									<TableCell colspan={5} class="p-3">
										<div class="space-y-4 rounded-lg border bg-card p-4">
											<div class="flex flex-wrap items-center justify-between gap-2 border-b pb-3">
												<div>
													<div class="text-xs font-semibold text-foreground">
														Cấu hình yếu tố điều chỉnh (T, Q, S) · {prod.sku} — {prod.name}
													</div>
													<div class="text-[11px] text-muted-foreground">
														Áp dụng riêng cho sản phẩm này (tính tồn kho mặc định, chiết khấu sỉ và hệ số quy mô S^0.85)
													</div>
												</div>
												<div class="flex items-center gap-3">
													<label class="inline-flex items-center gap-2 text-xs">
														<span>Bật điều chỉnh</span>
														<Switch bind:checked={prod.adjustments.enabled} />
													</label>
													<Button
														type="button"
														size="icon-xs"
														variant="ghost"
														aria-label="Đóng menu điều chỉnh"
														onclick={() => (editingAdjustmentId = null)}
													>
														<X class="size-3.5" aria-hidden="true" />
													</Button>
												</div>
											</div>

											{#if prod.adjustments.enabled}
												<div class="grid gap-5 md:grid-cols-3">
													<div class="space-y-2">
														<div class="flex items-center justify-between text-xs">
															<Label for={`t-${prod.id}`} class="font-medium">
																Chu kỳ nhập T (ngày)
															</Label>
															<Input
																id={`t-${prod.id}`}
																type="number"
																inputmode="numeric"
																min="1"
																max="90"
																bind:value={prod.adjustments.importCycleDays}
																class="h-7 w-20 tabular-nums text-right text-xs"
															/>
														</div>
														<Slider
															type="single"
															min={1}
															max={60}
															step={1}
															bind:value={prod.adjustments.importCycleDays}
														/>
													</div>

													<div class="space-y-2">
														<div class="flex items-center justify-between text-xs">
															<Label for={`q-${prod.id}`} class="font-medium">
																Lô nhập Q (sp/lần)
															</Label>
															<Input
																id={`q-${prod.id}`}
																type="number"
																inputmode="numeric"
																min="5"
																step="5"
																bind:value={prod.adjustments.batchQuantity}
																class="h-7 w-20 tabular-nums text-right text-xs"
															/>
														</div>
														<Slider
															type="single"
															min={10}
															max={1000}
															step={10}
															bind:value={prod.adjustments.batchQuantity}
														/>
													</div>

													<div class="space-y-2">
														<div class="flex items-center justify-between text-xs">
															<Label for={`s-${prod.id}`} class="font-medium">
																Quy mô S (hệ số)
															</Label>
															<Input
																id={`s-${prod.id}`}
																type="number"
																inputmode="decimal"
																min="0.25"
																max="10"
																step="0.25"
																bind:value={prod.adjustments.operationScale}
																class="h-7 w-20 tabular-nums text-right text-xs"
															/>
														</div>
														<Slider
															type="single"
															min={0.5}
															max={4}
															step={0.25}
															bind:value={prod.adjustments.operationScale}
														/>
													</div>
												</div>
											{:else}
												<p class="text-xs text-muted-foreground">
													Yếu tố điều chỉnh đang tắt cho sản phẩm này (mặc định quy mô S = 1.0x).
												</p>
											{/if}
										</div>
									</TableCell>
								</TableRow>
							{/if}
						{:else}
							<TableRow>
								<TableCell colspan={5} class="py-10 text-center text-xs text-muted-foreground">
									Chưa có sản phẩm nào. Hãy thêm sản phẩm ở trang Danh sách sản phẩm hoặc nạp bộ dữ liệu mẫu.
								</TableCell>
							</TableRow>
						{/each}
					</TableBody>
				</Table>
			</div>
		</CardContent>
	</Card>

	<!-- 2. Danh sách phiếu nhập kho (có phân trang cho 60–100 lượt nhập) -->
	<Card class="border shadow-none">
		<CardHeader class="border-b px-5 py-3.5">
			<div class="flex flex-wrap items-center justify-between gap-2">
				<div class="flex items-center gap-2">
					<Truck class="size-4 text-primary" aria-hidden="true" />
					<div>
						<CardTitle class="text-sm font-semibold">
							Danh sách phiếu nhập kho ({allBatches.length} lượt nhập)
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
						onchange={() => (batchPage = 1)}
						class="h-8 rounded-md border border-input bg-card px-2.5 text-xs"
					>
						<option value="ALL">Tất cả sản phẩm ({scenario.products.reduce((s, p) => s + p.importBatches.length, 0)})</option>
						{#each scenario.products as prod (prod.id)}
							<option value={prod.id}>{prod.sku} · {prod.name} ({prod.importBatches.length})</option>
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
							<TableHead class="min-w-48 px-3 text-xs">Sản phẩm</TableHead>
							<TableHead class="w-36 px-3 text-xs">Ngày nhập</TableHead>
							<TableHead class="w-28 px-3 text-xs">SL nhập (sp)</TableHead>
							<TableHead class="w-32 px-3 text-xs">Đơn giá (₫)</TableHead>
							<TableHead class="w-32 px-3 text-xs">Phí VC (₫)</TableHead>
							<TableHead class="w-12 px-3 text-right"></TableHead>
						</TableRow>
					</TableHeader>
					<TableBody>
						{#each pagedBatches as row (row.batch.id)}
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

			{#if totalBatchPages > 1}
				<div class="flex flex-wrap items-center justify-between gap-2 border-t px-4 py-3 text-xs text-muted-foreground">
					<span>
						Hiển thị {(safeBatchPage - 1) * PAGE_SIZE + 1}–{Math.min(
							safeBatchPage * PAGE_SIZE,
							allBatches.length
						)} / {allBatches.length} phiếu nhập
					</span>
					<div class="flex items-center gap-1.5">
						<Button
							type="button"
							size="xs"
							variant="outline"
							disabled={safeBatchPage <= 1}
							onclick={() => (batchPage = Math.max(1, safeBatchPage - 1))}
						>
							<ChevronLeft class="size-3.5" aria-hidden="true" />
							Trước
						</Button>
						<span class="px-2 font-mono text-xs text-foreground">
							Trang {safeBatchPage} / {totalBatchPages}
						</span>
						<Button
							type="button"
							size="xs"
							variant="outline"
							disabled={safeBatchPage >= totalBatchPages}
							onclick={() => (batchPage = Math.min(totalBatchPages, safeBatchPage + 1))}
						>
							Sau
							<ChevronRight class="size-3.5" aria-hidden="true" />
						</Button>
					</div>
				</div>
			{/if}
		</CardContent>
	</Card>
</div>
