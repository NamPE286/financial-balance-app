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
		COST_BASIS_LABELS,
		COST_GROUP_LABELS,
		createCostLedgerItem,
		type CostBasisType,
		type CostGroupCode,
		type FinancialScenarioInput
	} from '#lib/finance';
	import { ChevronLeft, ChevronRight, Plus, Search, Trash2, X } from '@lucide/svelte';

	interface Props {
		scenario: FinancialScenarioInput;
	}

	let { scenario = $bindable() }: Props = $props();

	let groupFilter: 'ALL' | CostGroupCode = $state('ALL');
	let basisFilter: 'ALL' | CostBasisType = $state('ALL');
	let searchQuery = $state('');
	let showCreateForm = $state(false);
	const PAGE_SIZE = 15;
	let currentPage = $state(1);

	// Biểu mẫu tạo phiếu chi mới
	let draftName = $state('');
	let draftGroup: CostGroupCode = $state('C');
	let draftBasis: CostBasisType = $state('fixed');
	let draftAmount = $state(2_000_000);
	let draftProductId = $state('');
	let draftScale = $state(true);
	let draftNote = $state('');

	let countByGroup = $derived({
		ALL: scenario.costItems.length,
		A: scenario.costItems.filter((c) => c.group === 'A').length,
		B: scenario.costItems.filter((c) => c.group === 'B').length,
		C: scenario.costItems.filter((c) => c.group === 'C').length,
		D: scenario.costItems.filter((c) => c.group === 'D').length
	});

	let filteredCostItems = $derived(
		scenario.costItems.filter((item) => {
			if (groupFilter !== 'ALL' && item.group !== groupFilter) return false;
			if (basisFilter !== 'ALL' && item.basis !== basisFilter) return false;
			const q = searchQuery.trim().toLowerCase();
			if (q) {
				const hit =
					item.code.toLowerCase().includes(q) ||
					item.name.toLowerCase().includes(q) ||
					(item.note ?? '').toLowerCase().includes(q);
				if (!hit) return false;
			}
			return true;
		})
	);

	let totalPages = $derived(Math.max(1, Math.ceil(filteredCostItems.length / PAGE_SIZE)));
	let safePage = $derived(Math.min(currentPage, totalPages));
	let pagedCostItems = $derived(
		filteredCostItems.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE)
	);

	const groupBadgeColor: Record<CostGroupCode, string> = {
		A: 'bg-sky-100 text-sky-700 dark:bg-sky-500/15 dark:text-sky-300',
		B: 'bg-amber-100 text-amber-700 dark:bg-amber-500/15 dark:text-amber-300',
		C: 'bg-orange-100 text-orange-700 dark:bg-orange-500/15 dark:text-orange-300',
		D: 'bg-violet-100 text-violet-700 dark:bg-violet-500/15 dark:text-violet-300'
	};

	const basisKeys = Object.keys(COST_BASIS_LABELS) as CostBasisType[];

	function isPercentBasis(basis: CostBasisType): boolean {
		return basis === 'percent_revenue' || basis === 'percent_cogs';
	}

	function handleCreateVoucher(event: SubmitEvent) {
		event.preventDefault();
		const created = createCostLedgerItem(scenario.costItems.length, {
			name: draftName,
			group: draftGroup,
			basis: draftBasis,
			amount: Number(draftAmount) || 0,
			scaleWithOperation: draftScale,
			productId: draftProductId || undefined,
			note: draftNote
		});
		scenario.costItems = [created, ...scenario.costItems];
		draftName = '';
		draftNote = '';
		draftProductId = '';
		draftAmount = isPercentBasis(draftBasis) ? 2 : 2_000_000;
		showCreateForm = false;
	}

	function handleDeleteVoucher(id: string) {
		scenario.costItems = scenario.costItems.filter((c) => c.id !== id);
	}
</script>

<!-- MÀN HÌNH SỔ QUỸ & CHI PHÍ (CHỈ ĐỂ NHẬP & QUẢN LÝ PHIẾU CHI, KHÔNG ANALYTICS, KHÔNG OVERLAP TEXT) -->
<Card class="border shadow-none">
	<!-- Thanh Tab lọc nhóm chi phí A-D + Nút Tạo phiếu chi -->
	<div class="flex flex-wrap items-center justify-between gap-3 border-b px-5 pt-3">
		<div class="flex flex-wrap items-center gap-1" role="tablist" aria-label="Lọc theo nhóm chi phí">
			{#each [
				{ id: 'ALL', label: 'Tất cả phiếu chi', count: countByGroup.ALL },
				{ id: 'A', label: 'Nhóm A · Nhập hàng', count: countByGroup.A },
				{ id: 'B', label: 'Nhóm B · Logistics', count: countByGroup.B },
				{ id: 'C', label: 'Nhóm C · Điểm bán', count: countByGroup.C },
				{ id: 'D', label: 'Nhóm D · Quản lý & Rủi ro', count: countByGroup.D }
			] as tab (tab.id)}
				<button
					type="button"
					role="tab"
					aria-selected={groupFilter === tab.id}
					onclick={() => (groupFilter = tab.id as 'ALL' | CostGroupCode)}
					class={`flex shrink-0 items-center gap-1.5 whitespace-nowrap border-b-2 px-3 pb-2.5 text-xs font-medium transition-colors ${
						groupFilter === tab.id
							? 'border-primary text-primary'
							: 'border-transparent text-muted-foreground hover:text-foreground'
					}`}
				>
					<span>{tab.label}</span>
					<Badge variant="secondary" class="h-4 px-1.5 tabular-nums text-[10px]">
						{tab.count}
					</Badge>
				</button>
			{/each}
		</div>

		<div class="pb-2.5">
			<Button type="button" size="sm" onclick={() => (showCreateForm = !showCreateForm)}>
				{#if showCreateForm}
					<X class="size-3.5" aria-hidden="true" />
					Đóng biểu mẫu
				{:else}
					<Plus class="size-3.5" aria-hidden="true" />
					Tạo phiếu chi
				{/if}
			</Button>
		</div>
	</div>

	<!-- Biểu mẫu Tạo phiếu chi mới -->
	{#if showCreateForm}
		<form
			onsubmit={handleCreateVoucher}
			class="space-y-3 border-b bg-sky-50/50 p-5 dark:bg-sky-500/5"
		>
			<div class="flex flex-wrap items-center justify-between gap-2">
				<h2 class="text-xs font-semibold text-foreground">Tạo phiếu chi mới trong Sổ quỹ</h2>
				<span class="text-[11px] text-muted-foreground">
					Có thể chọn chi phí chung toàn cửa hàng hoặc gắn riêng cho 1 sản phẩm cụ thể
				</span>
			</div>

			<div class="grid gap-3 sm:grid-cols-2 lg:grid-cols-6">
				<div class="lg:col-span-2">
					<Label for="new-cost-name" class="text-xs">Tên khoản chi / Diễn giải *</Label>
					<Input
						id="new-cost-name"
						type="text"
						required
						placeholder="Ví dụ: Thuê mặt bằng, Phí đóng gói hộp..."
						bind:value={draftName}
						class="mt-1 h-8 bg-card text-xs"
					/>
				</div>

				<div>
					<Label for="new-cost-group" class="text-xs">Nhóm chi phí</Label>
					<select
						id="new-cost-group"
						bind:value={draftGroup}
						class="mt-1 flex h-8 w-full rounded-md border border-input bg-card px-2 text-xs focus-visible:outline-2 focus-visible:outline-ring"
					>
						{#each (['A', 'B', 'C', 'D'] as CostGroupCode[]) as code (code)}
							<option value={code}>{COST_GROUP_LABELS[code]}</option>
						{/each}
					</select>
				</div>

				<div>
					<Label for="new-cost-basis" class="text-xs">Cách tính</Label>
					<select
						id="new-cost-basis"
						bind:value={draftBasis}
						onchange={() => {
							draftScale = draftBasis === 'fixed';
							if (isPercentBasis(draftBasis) && draftAmount > 50) draftAmount = 2;
						}}
						class="mt-1 flex h-8 w-full rounded-md border border-input bg-card px-2 text-xs focus-visible:outline-2 focus-visible:outline-ring"
					>
						{#each basisKeys as b (b)}
							<option value={b}>{COST_BASIS_LABELS[b]}</option>
						{/each}
					</select>
				</div>

				<div>
					<Label for="new-cost-amount" class="text-xs">
						Định mức ({isPercentBasis(draftBasis) ? '%' : '₫'}) *
					</Label>
					<Input
						id="new-cost-amount"
						type="number"
						inputmode="decimal"
						required
						min="0"
						step="any"
						bind:value={draftAmount}
						class="mt-1 h-8 bg-card tabular-nums text-xs"
					/>
				</div>

				<div>
					<Label for="new-cost-product" class="text-xs">Phạm vi áp dụng</Label>
					<select
						id="new-cost-product"
						bind:value={draftProductId}
						class="mt-1 flex h-8 w-full rounded-md border border-input bg-card px-2 text-xs focus-visible:outline-2 focus-visible:outline-ring"
					>
						<option value="">Toàn cửa hàng (Chung)</option>
						{#each scenario.products as prod (prod.id)}
							<option value={prod.id}>{prod.sku} · {prod.name}</option>
						{/each}
					</select>
				</div>
			</div>

			<div class="flex flex-wrap items-center justify-between gap-3">
				<div class="flex flex-wrap items-center gap-4">
					<label class="inline-flex items-center gap-2 text-xs text-muted-foreground">
						<input type="checkbox" bind:checked={draftScale} class="accent-primary" />
						Nhân hệ số quy mô S^0.85
					</label>
					<Input
						type="text"
						aria-label="Ghi chú phiếu chi"
						placeholder="Ghi chú thêm (không bắt buộc)"
						bind:value={draftNote}
						class="h-8 w-64 bg-card text-xs"
					/>
				</div>

				<div class="flex gap-2">
					<Button
						type="button"
						size="sm"
						variant="outline"
						onclick={() => (showCreateForm = false)}
					>
						Hủy
					</Button>
					<Button type="submit" size="sm">Lưu phiếu chi</Button>
				</div>
			</div>
		</form>
	{/if}

	<!-- Thanh tìm kiếm & lọc cách tính -->
	<search class="flex flex-wrap items-center gap-2.5 border-b px-5 py-3">
		<div class="relative min-w-56 flex-1">
			<Search
				class="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-muted-foreground"
				aria-hidden="true"
			/>
			<Input
				type="search"
				aria-label="Tìm kiếm phiếu chi theo mã hoặc diễn giải"
				placeholder="Tìm mã phiếu (PC001...), tên khoản chi, ghi chú..."
				bind:value={searchQuery}
				class="h-8 pl-8 text-xs"
			/>
		</div>

		<select
			aria-label="Lọc theo cách tính chi phí"
			bind:value={basisFilter}
			class="h-8 rounded-md border border-input bg-card px-2.5 text-xs text-foreground focus-visible:outline-2 focus-visible:outline-ring"
		>
			<option value="ALL">Tất cả cách tính</option>
			{#each basisKeys as b (b)}
				<option value={b}>{COST_BASIS_LABELS[b]}</option>
			{/each}
		</select>
	</search>

	<!-- Bảng danh sách phiếu chi (rộng rãi, min-w cố định chống overlap text hoàn toàn) -->
	<div class="overflow-x-auto">
		<Table class="min-w-[940px]">
			<TableHeader class="bg-muted/70">
				<TableRow>
					<TableHead class="w-14 px-3 text-xs">Dùng</TableHead>
					<TableHead class="w-24 px-3 text-xs">Mã phiếu</TableHead>
					<TableHead class="min-w-56 px-3 text-xs">Hạng mục chi phí</TableHead>
					<TableHead class="w-28 px-3 text-xs">Nhóm</TableHead>
					<TableHead class="w-48 px-3 text-xs">Cách tính</TableHead>
					<TableHead class="w-36 px-3 text-xs">Định mức</TableHead>
					<TableHead class="w-44 px-3 text-xs">Phạm vi</TableHead>
					<TableHead class="w-12 px-3 text-right"></TableHead>
				</TableRow>
			</TableHeader>
			<TableBody>
				{#each pagedCostItems as item (item.id)}
					<TableRow class={!item.active ? 'opacity-50' : ''}>
						<TableCell class="px-3">
							<Switch
								aria-label={`Áp dụng khoản chi ${item.name}`}
								bind:checked={item.active}
							/>
						</TableCell>

						<TableCell class="px-3 font-mono text-xs font-semibold whitespace-nowrap text-primary">
							{item.code}
						</TableCell>

						<TableCell class="px-3">
							<Input
								type="text"
								aria-label={`Tên khoản chi ${item.code}`}
								bind:value={item.name}
								class="h-8 w-full text-xs font-medium"
							/>
						</TableCell>

						<TableCell class="px-3">
							<select
								aria-label={`Nhóm chi phí cho ${item.code}`}
								bind:value={item.group}
								class={`h-8 w-full rounded-md border border-transparent px-2 text-xs font-medium ${groupBadgeColor[item.group]}`}
							>
								<option value="A">Nhóm A</option>
								<option value="B">Nhóm B</option>
								<option value="C">Nhóm C</option>
								<option value="D">Nhóm D</option>
							</select>
						</TableCell>

						<TableCell class="px-3">
							<select
								aria-label={`Cách tính cho ${item.code}`}
								bind:value={item.basis}
								class="h-8 w-full rounded-md border border-input bg-card px-2 text-xs text-foreground"
							>
								{#each basisKeys as b (b)}
									<option value={b}>{COST_BASIS_LABELS[b]}</option>
								{/each}
							</select>
						</TableCell>

						<TableCell class="px-3">
							<div class="flex items-center gap-1.5">
								<Input
									type="number"
									inputmode="decimal"
									aria-label={`Định mức ${item.name}`}
									min="0"
									step="any"
									bind:value={item.amount}
									class="h-8 w-28 tabular-nums text-xs"
								/>
								<span class="shrink-0 text-xs text-muted-foreground">
									{isPercentBasis(item.basis) ? '%' : '₫'}
								</span>
							</div>
						</TableCell>

						<TableCell class="px-3">
							<select
								aria-label={`Phạm vi áp dụng cho ${item.code}`}
								value={item.productId ?? ''}
								onchange={(e) => {
									const v = (e.currentTarget as HTMLSelectElement).value;
									item.productId = v || undefined;
								}}
								class="h-8 w-full rounded-md border border-input bg-card px-2 text-xs text-foreground"
							>
								<option value="">Toàn cửa hàng</option>
								{#each scenario.products as prod (prod.id)}
									<option value={prod.id}>{prod.sku} · {prod.name}</option>
								{/each}
							</select>
						</TableCell>

						<TableCell class="px-3 text-right">
							<Button
								type="button"
								size="icon-xs"
								variant="ghost"
								aria-label={`Xóa phiếu chi ${item.code}`}
								onclick={() => handleDeleteVoucher(item.id)}
							>
								<Trash2 class="size-3.5 text-muted-foreground" aria-hidden="true" />
							</Button>
						</TableCell>
					</TableRow>
				{:else}
					<TableRow>
						<TableCell colspan={8} class="py-12 text-center">
							<div class="space-y-2.5">
								<p class="text-xs font-medium text-foreground">
									{scenario.costItems.length === 0
										? 'Sổ quỹ chưa có phiếu chi nào. Bấm "+ Tạo phiếu chi" để bắt đầu nhập chi phí.'
										: 'Không có phiếu chi nào khớp bộ lọc hiện tại.'}
								</p>
								{#if scenario.costItems.length === 0}
									<Button type="button" size="sm" onclick={() => (showCreateForm = true)}>
										<Plus class="size-3.5" aria-hidden="true" />
										Tạo phiếu chi đầu tiên
									</Button>
								{/if}
							</div>
						</TableCell>
					</TableRow>
				{/each}
			</TableBody>
		</Table>
	</div>

	{#if totalPages > 1}
		<div class="flex flex-wrap items-center justify-between gap-2 border-t px-5 py-3 text-xs text-muted-foreground">
			<span>
				Hiển thị {(safePage - 1) * PAGE_SIZE + 1}–{Math.min(
					safePage * PAGE_SIZE,
					filteredCostItems.length
				)} / {filteredCostItems.length} phiếu chi
			</span>
			<div class="flex items-center gap-1.5">
				<Button
					type="button"
					size="xs"
					variant="outline"
					disabled={safePage <= 1}
					onclick={() => (currentPage = Math.max(1, safePage - 1))}
				>
					<ChevronLeft class="size-3.5" aria-hidden="true" />
					Trước
				</Button>
				<span class="px-2 font-mono text-xs text-foreground">
					Trang {safePage} / {totalPages}
				</span>
				<Button
					type="button"
					size="xs"
					variant="outline"
					disabled={safePage >= totalPages}
					onclick={() => (currentPage = Math.min(totalPages, safePage + 1))}
				>
					Sau
					<ChevronRight class="size-3.5" aria-hidden="true" />
				</Button>
			</div>
		</div>
	{/if}
</Card>
