<script lang="ts">
	import { Badge } from '#lib/components/ui/badge/index.js';
	import { Button } from '#lib/components/ui/button/index.js';
	import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '#lib/components/ui/card/index.js';
	import { Input } from '#lib/components/ui/input/index.js';
	import { Label } from '#lib/components/ui/label/index.js';
	import type { AppSection } from './nav-types.js';
	import { PRESET_SCENARIOS, type FinancialScenarioInput } from '#lib/finance';
	import {
		ArrowRight,
		BarChart3,
		Package,
		Plus,
		ReceiptText,
		Sparkles,
		Store,
		Warehouse
	} from '@lucide/svelte';

	interface Props {
		scenario: FinancialScenarioInput;
		onNavigate: (section: AppSection) => void;
		onSelectPreset: (presetId: string) => void;
	}

	let { scenario = $bindable(), onNavigate, onSelectPreset }: Props = $props();

	let totalBatches = $derived(
		scenario.products.reduce((acc, p) => acc + p.importBatches.length, 0)
	);
	let isEmpty = $derived(scenario.products.length === 0 && scenario.costItems.length === 0);
</script>

<!-- TRANG TỔNG QUAN / KHỞI TẠO DỮ LIỆU (KHÔNG TRỘN ANALYTICS; CHỈ DẪN LUỒNG NHẬP LIỆU & MỞ BÁO CÁO) -->
<div class="space-y-4">
	<Card class="border shadow-none">
		<CardContent class="p-6">
			<div class="flex flex-wrap items-start justify-between gap-4">
				<div class="max-w-2xl space-y-1.5">
					<Badge variant={isEmpty ? 'secondary' : 'outline'}>
						{isEmpty ? 'Chế độ khởi tạo trống · Sẵn sàng demo' : 'Kịch bản đang hoạt động'}
					</Badge>
					<h2 class="text-lg font-bold tracking-tight text-foreground">
						{isEmpty
							? 'Bắt đầu nhập dữ liệu bán hàng & chi phí để tính Cân bằng tài chính'
							: scenario.name}
					</h2>
					<p class="text-xs text-muted-foreground">
						{isEmpty
							? 'Nhập dữ liệu ở các phân hệ Danh sách sản phẩm, Sổ quỹ và Kho & Nhập hàng, sau đó mở trang Báo cáo tài chính để xem toàn bộ tính toán cân bằng và thuật toán Phương pháp tính.'
							: scenario.description || 'Cập nhật danh mục sản phẩm, phiếu chi hoặc mở Báo cáo tài chính để xem kết quả phân tích.'}
					</p>
				</div>

				{#if !isEmpty}
					<Button type="button" size="sm" onclick={() => onNavigate('reports')}>
						<BarChart3 class="size-4" aria-hidden="true" />
						Mở Báo cáo tài chính
					</Button>
				{/if}
			</div>

			{#if !isEmpty}
				<div class="mt-4 max-w-md">
					<Label for="overview-scenario-name" class="text-xs text-muted-foreground">
						Tên kịch bản / Cửa hàng
					</Label>
					<Input
						id="overview-scenario-name"
						type="text"
						bind:value={scenario.name}
						class="mt-1 h-8 text-xs font-medium"
					/>
				</div>
			{/if}

			<!-- 4 thẻ lối tắt phân hệ -->
			<div class="mt-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
				<button
					type="button"
					onclick={() => onNavigate('products')}
					class="flex flex-col items-start gap-2 rounded-xl border bg-card p-4 text-left transition-colors hover:border-primary hover:bg-sky-50/40 dark:hover:bg-sky-500/10"
				>
					<div class="flex w-full items-center justify-between">
						<span class="flex size-9 items-center justify-center rounded-lg bg-sky-100 text-sky-600 dark:bg-sky-500/15 dark:text-sky-400">
							<Package class="size-4.5" aria-hidden="true" />
						</span>
						<Badge variant="outline" class="tabular-nums text-[11px]">
							{scenario.products.length} SP
						</Badge>
					</div>
					<div class="text-sm font-semibold">1. Danh sách sản phẩm</div>
					<p class="text-xs text-muted-foreground">
						Nhập SKU, giá bán, giá vốn chuẩn và bấm vào từng SP để cấu hình chi tiết.
					</p>
					<span class="mt-auto inline-flex items-center gap-1 pt-1 text-xs font-medium text-primary">
						<Plus class="size-3.5" aria-hidden="true" />
						Nhập sản phẩm
					</span>
				</button>

				<button
					type="button"
					onclick={() => onNavigate('inventory')}
					class="flex flex-col items-start gap-2 rounded-xl border bg-card p-4 text-left transition-colors hover:border-primary hover:bg-sky-50/40 dark:hover:bg-sky-500/10"
				>
					<div class="flex w-full items-center justify-between">
						<span class="flex size-9 items-center justify-center rounded-lg bg-violet-100 text-violet-600 dark:bg-violet-500/15 dark:text-violet-400">
							<Warehouse class="size-4.5" aria-hidden="true" />
						</span>
						<Badge variant="outline" class="tabular-nums text-[11px]">
							{totalBatches} lượt nhập
						</Badge>
					</div>
					<div class="text-sm font-semibold">2. Kho & Nhập hàng</div>
					<p class="text-xs text-muted-foreground">
						Nhập tồn kho đầu kỳ, tạo các phiếu nhập kho theo lô và tham số T, Q, S.
					</p>
					<span class="mt-auto inline-flex items-center gap-1 pt-1 text-xs font-medium text-primary">
						<Plus class="size-3.5" aria-hidden="true" />
						Nhập tồn & phiếu nhập
					</span>
				</button>

				<button
					type="button"
					onclick={() => onNavigate('costs')}
					class="flex flex-col items-start gap-2 rounded-xl border bg-card p-4 text-left transition-colors hover:border-primary hover:bg-sky-50/40 dark:hover:bg-sky-500/10"
				>
					<div class="flex w-full items-center justify-between">
						<span class="flex size-9 items-center justify-center rounded-lg bg-amber-100 text-amber-600 dark:bg-amber-500/15 dark:text-amber-400">
							<ReceiptText class="size-4.5" aria-hidden="true" />
						</span>
						<Badge variant="outline" class="tabular-nums text-[11px]">
							{scenario.costItems.length} phiếu chi
						</Badge>
					</div>
					<div class="text-sm font-semibold">3. Sổ quỹ & Chi phí</div>
					<p class="text-xs text-muted-foreground">
						Khai báo các khoản chi vận hành (nhóm A–D) cho toàn cửa hàng hoặc từng sản phẩm.
					</p>
					<span class="mt-auto inline-flex items-center gap-1 pt-1 text-xs font-medium text-primary">
						<Plus class="size-3.5" aria-hidden="true" />
						Tạo phiếu chi
					</span>
				</button>

				<button
					type="button"
					onclick={() => onNavigate('reports')}
					class="flex flex-col items-start gap-2 rounded-xl border border-primary/40 bg-sky-50/50 p-4 text-left transition-colors hover:border-primary hover:bg-sky-50 dark:bg-sky-500/10 dark:hover:bg-sky-500/15"
				>
					<div class="flex w-full items-center justify-between">
						<span class="flex size-9 items-center justify-center rounded-lg bg-primary text-primary-foreground">
							<BarChart3 class="size-4.5" aria-hidden="true" />
						</span>
						<Badge variant="secondary" class="text-[11px]">Tính số liệu</Badge>
					</div>
					<div class="text-sm font-semibold text-foreground">4. Báo cáo tài chính</div>
					<p class="text-xs text-muted-foreground">
						Tính cán cân lợi nhuận, điểm hòa vốn X*, dự báo tồn kho và kiểm chứng Phương pháp tính.
					</p>
					<span class="mt-auto inline-flex items-center gap-1 pt-1 text-xs font-semibold text-primary">
						Mở trang Báo cáo
						<ArrowRight class="size-3.5" aria-hidden="true" />
					</span>
				</button>
			</div>
		</CardContent>
	</Card>

	<!-- Nạp nhanh dữ liệu mẫu (Prefill Data) -->
	<Card class="border shadow-none">
		<CardHeader class="border-b px-5 py-3.5">
			<div class="flex items-center gap-2">
				<Sparkles class="size-4 text-primary" aria-hidden="true" />
				<CardTitle class="text-sm font-semibold">Nạp nhanh dữ liệu mẫu (Prefill Data)</CardTitle>
			</div>
			<CardDescription class="text-xs">
				Điền sẵn danh mục nhiều sản phẩm, tồn đầu kỳ, nhiều lượt nhập kho và sổ quỹ chi phí để demo nhanh
			</CardDescription>
		</CardHeader>
		<CardContent class="grid gap-4 p-5 md:grid-cols-3">
			{#each PRESET_SCENARIOS as preset (preset.id)}
				<div class="flex flex-col justify-between rounded-xl border bg-muted/20 p-4">
					<div>
						<div class="flex items-center gap-2">
							<Store class="size-4 text-primary" aria-hidden="true" />
							<h3 class="text-sm font-semibold text-foreground">{preset.name}</h3>
						</div>
						<p class="mt-1.5 text-xs text-muted-foreground">{preset.description}</p>
						<div class="mt-3 flex flex-wrap gap-1.5 text-[11px]">
							<Badge variant="outline">{preset.products.length} sản phẩm</Badge>
							<Badge variant="outline">
								{preset.products.reduce((s, p) => s + p.importBatches.length, 0)} lượt nhập
							</Badge>
							<Badge variant="outline">{preset.costItems.length} phiếu chi</Badge>
						</div>
					</div>
					<Button
						type="button"
						size="sm"
						variant={scenario.id === preset.id ? 'secondary' : 'default'}
						class="mt-4 w-full"
						onclick={() => onSelectPreset(preset.id)}
					>
						<Sparkles class="size-3.5" aria-hidden="true" />
						{scenario.id === preset.id ? 'Đang sử dụng mẫu này' : 'Prefill dữ liệu này'}
					</Button>
				</div>
			{/each}
		</CardContent>
	</Card>
</div>
