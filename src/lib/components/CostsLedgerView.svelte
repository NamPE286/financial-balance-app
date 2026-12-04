<script lang="ts">
	import { Badge } from '#lib/components/ui/badge/index.js';
	import { Button } from '#lib/components/ui/button/index.js';
	import { Card, CardContent } from '#lib/components/ui/card/index.js';
	import { Input } from '#lib/components/ui/input/index.js';
	import { Label } from '#lib/components/ui/label/index.js';
	import { Switch } from '#lib/components/ui/switch/index.js';
	import {
		Table,
		TableBody,
		TableCell,
		TableFooter,
		TableHead,
		TableHeader,
		TableRow
	} from '#lib/components/ui/table/index.js';
	import {
		COST_BASIS_LABELS,
		COST_GROUP_LABELS,
		createCostLedgerItem,
		formatPercent,
		formatVND,
		type CostBasisType,
		type CostGroupCode,
		type FinancialAnalysisResult,
		type FinancialScenarioInput
	} from '#lib/finance';
	import {
		ArrowDownCircle,
		ArrowRight,
		ArrowUpCircle,
		Percent,
		Plus,
		Search,
		Trash2,
		Wallet,
		X
	} from '@lucide/svelte';

	interface Props {
		scenario: FinancialScenarioInput;
		analysis: FinancialAnalysisResult;
		onOpenProducts: () => void;
	}

	let { scenario = $bindable(), analysis, onOpenProducts }: Props = $props();

	let groupFilter: 'ALL' | CostGroupCode = $state('ALL');
	let basisFilter: 'ALL' | CostBasisType = $state('ALL');
	let searchQuery = $state('');
	let showCreateForm = $state(false);

	// Biểu mẫu Tạo phiếu chi mới
	let draftName = $state('');
	let draftGroup: CostGroupCode = $state('C');
	let draftBasis: CostBasisType = $state('fixed');
	let draftAmount = $state(2_000_000);
	let draftScale = $state(true);
	let draftNote = $state('');

	let evaluatedById = $derived(new Map(analysis.costs.evaluatedItems.map((e) => [e.id, e])));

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

	let showAutoCogsRow = $derived(
		(groupFilter === 'ALL' || groupFilter === 'A') &&
			basisFilter === 'ALL' &&
			(searchQuery.trim() === '' ||
				'giá vốn hàng nhập auto-cogs'.includes(searchQuery.trim().toLowerCase()))
	);

	let filteredTotalCost = $derived(
		(showAutoCogsRow ? analysis.costs.productsCogs + analysis.costs.batchShippingFees : 0) +
			filteredCostItems.reduce((sum, item) => sum + (evaluatedById.get(item.id)?.computedCost ?? 0), 0)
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
			note: draftNote
		});
		scenario.costItems = [created, ...scenario.costItems];
		draftName = '';
		draftNote = '';
		draftAmount = draftBasis === 'fixed' ? 2_000_000 : 1;
		showCreateForm = false;
	}

	function handleDeleteVoucher(id: string) {
		scenario.costItems = scenario.costItems.filter((c) => c.id !== id);
	}
</script>

<div class="space-y-4">
	<!-- 1. Thanh tổng hợp Sổ quỹ Sapo (Thu — Chi — Tồn quỹ — Tỷ lệ chi) -->
	<Card class="border shadow-none">
		<CardContent class="p-0">
			<div class="grid divide-y sm:grid-cols-2 sm:divide-y-0 xl:grid-cols-4 xl:divide-x">
				<div class="flex items-start gap-3 p-4">
					<span class="flex size-9 shrink-0 items-center justify-center rounded-full bg-emerald-100 text-emerald-600 dark:bg-emerald-500/15 dark:text-emerald-400">
						<ArrowUpCircle class="size-5" aria-hidden="true" />
					</span>
					<div>
						<div class="text-xs text-muted-foreground">Tổng thu dự kiến (Doanh thu R)</div>
						<div class="mt-0.5 tabular-nums text-lg font-bold text-profit">
							+{formatVND(analysis.revenue)}
						</div>
					</div>
				</div>

				<div class="flex items-start gap-3 p-4">
					<span class="flex size-9 shrink-0 items-center justify-center rounded-full bg-rose-100 text-rose-600 dark:bg-rose-500/15 dark:text-rose-400">
						<ArrowDownCircle class="size-5" aria-hidden="true" />
					</span>
					<div>
						<div class="text-xs text-muted-foreground">Tổng chi vận hành (A–D)</div>
						<div class="mt-0.5 tabular-nums text-lg font-bold text-loss">
							-{formatVND(analysis.costs.total)}
						</div>
						<div class="text-[11px] text-muted-foreground">
							{analysis.activeCostItemCount} phiếu chi + giá vốn hàng nhập
						</div>
					</div>
				</div>

				<div class="flex items-start gap-3 p-4">
					<span class="flex size-9 shrink-0 items-center justify-center rounded-full bg-sky-100 text-sky-600 dark:bg-sky-500/15 dark:text-sky-400">
						<Wallet class="size-5" aria-hidden="true" />
					</span>
					<div>
						<div class="text-xs text-muted-foreground">Tồn quỹ / Lợi nhuận (P = R - C)</div>
						<div
							class="mt-0.5 tabular-nums text-lg font-bold"
							class:text-profit={analysis.balanceStatus === 'profit'}
							class:text-loss={analysis.balanceStatus === 'loss'}
						>
							{formatVND(analysis.profit)}
						</div>
					</div>
				</div>

				<div class="flex items-start gap-3 p-4">
					<span class="flex size-9 shrink-0 items-center justify-center rounded-full bg-violet-100 text-violet-600 dark:bg-violet-500/15 dark:text-violet-400">
						<Percent class="size-5" aria-hidden="true" />
					</span>
					<div>
						<div class="text-xs text-muted-foreground">Tỷ lệ chi phí / Doanh thu</div>
						<div class="mt-0.5 tabular-nums text-lg font-bold">
							{formatPercent(analysis.costToRevenuePercent)}
						</div>
						<div class="text-[11px] text-muted-foreground">
							A: {formatPercent(analysis.costs.shares.groupA, 0)} · B: {formatPercent(analysis.costs.shares.groupB, 0)} · C: {formatPercent(analysis.costs.shares.groupC, 0)} · D: {formatPercent(analysis.costs.shares.groupD, 0)}
						</div>
					</div>
				</div>
			</div>
		</CardContent>
	</Card>

	<!-- 2. Bảng Sổ quỹ & Danh sách phiếu chi (Sapo Cashbook Screen) -->
	<Card class="border shadow-none">
		<!-- Group Tabs + Tạo phiếu chi -->
		<div class="flex flex-wrap items-center justify-between gap-3 border-b px-5 pt-3">
			<div class="flex flex-wrap items-center gap-1" role="tablist" aria-label="Lọc theo nhóm chi phí">
				{#each [
					{ id: 'ALL', label: 'Tất cả phiếu chi', amount: analysis.costs.total },
					{ id: 'A', label: 'A. Nhập hàng', amount: analysis.costs.groupA },
					{ id: 'B', label: 'B. Logistics', amount: analysis.costs.groupB },
					{ id: 'C', label: 'C. Điểm bán', amount: analysis.costs.groupC },
					{ id: 'D', label: 'D. Quản lý & rủi ro', amount: analysis.costs.groupD }
				] as tab (tab.id)}
					<button
						type="button"
						role="tab"
						aria-selected={groupFilter === tab.id}
						onclick={() => (groupFilter = tab.id as 'ALL' | CostGroupCode)}
						class={`flex items-center gap-1.5 border-b-2 px-2.5 pb-2.5 text-xs font-medium transition-colors ${
							groupFilter === tab.id
								? 'border-primary text-primary'
								: 'border-transparent text-muted-foreground hover:text-foreground'
						}`}
					>
						<span>{tab.label}</span>
						<span class="rounded bg-muted px-1.5 py-0.5 tabular-nums text-[10px] text-muted-foreground">
							{formatVND(tab.amount)}
						</span>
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
				<div class="flex items-center justify-between">
					<h2 class="text-xs font-semibold text-foreground">Tạo phiếu chi mới trong Sổ quỹ</h2>
					<span class="text-[11px] text-muted-foreground">
						Tự động tính vào tổng chi phí C và điểm hòa vốn X*
					</span>
				</div>

				<div class="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
					<div class="lg:col-span-2">
						<Label for="new-cost-name" class="text-xs">Tên khoản chi / Diễn giải *</Label>
						<Input
							id="new-cost-name"
							type="text"
							required
							placeholder="Ví dụ: Thuê bảo vệ cửa hàng, Phí gói quà..."
							bind:value={draftName}
							class="mt-1 h-8 bg-card text-xs"
						/>
					</div>

					<div>
						<Label for="new-cost-group" class="text-xs">Nhóm chi phí</Label>
						<select
							id="new-cost-group"
							bind:value={draftGroup}
							class="mt-1 flex h-8 w-full rounded-md border border-input bg-card px-2.5 text-xs focus-visible:outline-2 focus-visible:outline-ring"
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
							class="mt-1 flex h-8 w-full rounded-md border border-input bg-card px-2.5 text-xs focus-visible:outline-2 focus-visible:outline-ring"
						>
							{#each basisKeys as b (b)}
								<option value={b}>{COST_BASIS_LABELS[b]}</option>
							{/each}
						</select>
					</div>

					<div>
						<Label for="new-cost-amount" class="text-xs">
							Định mức ({isPercentBasis(draftBasis) ? '%' : 'VND'}) *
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
				</div>

				<div class="flex flex-wrap items-center justify-between gap-3">
					<div class="flex flex-wrap items-center gap-4">
						<label class="inline-flex items-center gap-2 text-xs text-muted-foreground">
							<input type="checkbox" bind:checked={draftScale} class="accent-primary" />
							Tăng theo hệ số quy mô S^0.85 khi mở rộng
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
						<Button type="submit" size="sm">Tạo phiếu chi</Button>
					</div>
				</div>
			</form>
		{/if}

		<!-- Sapo Search & Basis Filter Toolbar -->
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

		<!-- Bảng danh sách phiếu chi (Sapo Cashbook Table) -->
		<div class="overflow-x-auto">
			<Table>
				<TableHeader class="bg-muted/70">
					<TableRow>
						<TableHead class="w-12 px-2 text-xs">Dùng</TableHead>
						<TableHead class="min-w-44 px-2 text-xs">Mã & Hạng mục chi phí</TableHead>
						<TableHead class="w-24 px-2 text-xs">Nhóm</TableHead>
						<TableHead class="w-36 px-2 text-xs">Cách tính</TableHead>
						<TableHead class="w-28 px-2 text-xs">Định mức</TableHead>
						<TableHead class="px-2 text-right text-xs">Chi phí / tháng</TableHead>
						<TableHead class="w-10 px-2 text-right"></TableHead>
					</TableRow>
				</TableHeader>
				<TableBody>
					<!-- Dòng hệ thống: Giá vốn tự động từ Danh sách sản phẩm -->
					{#if showAutoCogsRow}
						<TableRow class="bg-sky-50/60 dark:bg-sky-500/10">
							<TableCell class="px-2">
								<Badge variant="secondary" class="px-1.5 text-[10px]">Tự động</Badge>
							</TableCell>
							<TableCell class="px-2">
								<div class="flex items-center gap-1.5">
									<span class="font-mono text-[11px] font-semibold text-primary">AUTO-COGS</span>
									<span class="text-xs font-semibold text-foreground">
										Tổng giá vốn ({analysis.activeProductCount} SP đang bán)
									</span>
								</div>
								<div class="text-[11px] text-muted-foreground">
									Giá vốn BQ: {formatVND(analysis.costs.averageUnitPurchaseCost)}/sp
									{#if analysis.costs.batchShippingFees > 0}
										· Phí VC phiếu nhập: +{formatVND(analysis.costs.batchShippingFees)}
									{/if}
								</div>
							</TableCell>
							<TableCell class="px-2">
								<span class={`inline-flex rounded px-2 py-0.5 text-[11px] font-medium ${groupBadgeColor.A}`}>
									Nhóm A
								</span>
							</TableCell>
							<TableCell class="px-2 text-[11px] text-muted-foreground">
								Tự động từ SP
							</TableCell>
							<TableCell class="px-2">
								<Button type="button" size="xs" variant="outline" onclick={onOpenProducts}>
									DS SP
									<ArrowRight class="size-3" aria-hidden="true" />
								</Button>
							</TableCell>
							<TableCell class="px-2 text-right tabular-nums text-xs font-bold text-foreground">
								{formatVND(analysis.costs.productsCogs + analysis.costs.batchShippingFees)}
							</TableCell>
							<TableCell class="px-2"></TableCell>
						</TableRow>
					{/if}

					{#each filteredCostItems as item (item.id)}
						{@const ev = evaluatedById.get(item.id)}
						<TableRow class={!item.active ? 'opacity-50' : ''}>
							<TableCell class="px-2">
								<Switch
									aria-label={`Áp dụng khoản chi ${item.name}`}
									bind:checked={item.active}
								/>
							</TableCell>

							<TableCell class="px-2">
								<div class="flex items-center gap-1.5">
									<span class="shrink-0 font-mono text-[11px] font-semibold text-primary">
										{item.code}
									</span>
									<Input
										type="text"
										aria-label={`Tên khoản chi ${item.code}`}
										bind:value={item.name}
										class="h-8 min-w-32 text-xs font-medium"
									/>
								</div>
							</TableCell>

							<TableCell class="px-2">
								<select
									aria-label={`Nhóm chi phí cho ${item.code}`}
									bind:value={item.group}
									class={`h-8 w-full rounded-md border border-transparent px-1.5 text-xs font-medium ${groupBadgeColor[item.group]}`}
								>
									<option value="A">Nhóm A</option>
									<option value="B">Nhóm B</option>
									<option value="C">Nhóm C</option>
									<option value="D">Nhóm D</option>
								</select>
							</TableCell>

							<TableCell class="px-2">
								<select
									aria-label={`Cách tính cho ${item.code}`}
									bind:value={item.basis}
									class="h-8 w-full rounded-md border border-input bg-card px-1.5 text-xs"
								>
									{#each basisKeys as b (b)}
										<option value={b}>{COST_BASIS_LABELS[b]}</option>
									{/each}
								</select>
							</TableCell>

							<TableCell class="px-2">
								<div class="flex items-center gap-1">
									<Input
										type="number"
										inputmode="decimal"
										aria-label={`Định mức ${item.name}`}
										min="0"
										step="any"
										bind:value={item.amount}
										class="h-8 w-24 tabular-nums text-xs"
									/>
									<span class="text-[11px] text-muted-foreground">
										{isPercentBasis(item.basis) ? '%' : '₫'}
									</span>
								</div>
							</TableCell>

							<TableCell class="px-2 text-right tabular-nums text-xs font-semibold">
								{formatVND(ev?.computedCost ?? 0)}
								<div class="text-[10px] font-normal text-muted-foreground">
									{formatPercent(ev?.sharePercent ?? 0, 1)}
								</div>
							</TableCell>

							<TableCell class="px-2 text-right">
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
						{#if !showAutoCogsRow}
							<TableRow>
								<TableCell colspan={7} class="py-8 text-center text-xs text-muted-foreground">
									Không có phiếu chi nào khớp bộ lọc. Bấm "+ Tạo phiếu chi" để thêm khoản chi mới.
								</TableCell>
							</TableRow>
						{/if}
					{/each}
				</TableBody>
				<TableFooter>
					<TableRow>
						<TableCell colspan={5} class="px-2 text-xs font-semibold">
							Tổng chi phí đang hiển thị ({filteredCostItems.length} phiếu chi{showAutoCogsRow
								? ' + Giá vốn tự động'
								: ''})
						</TableCell>
						<TableCell class="px-2 text-right tabular-nums text-sm font-bold text-foreground">
							{formatVND(filteredTotalCost)}
						</TableCell>
						<TableCell class="px-2"></TableCell>
					</TableRow>
				</TableFooter>
			</Table>
		</div>
	</Card>
</div>
