<script lang="ts">
	import { Button } from '#lib/components/ui/button/index.js';
	import {
		formatCompactVND,
		formatQuantity,
		type FinancialAnalysisResult,
		type FinancialScenarioInput
	} from '#lib/finance';
	import type { SectionMeta } from './nav-types.js';
	import {
		ArrowDownRight,
		ArrowUpRight,
		Download,
		Menu,
		Moon,
		RotateCcw,
		Save,
		Store,
		Sun,
		Upload
	} from '@lucide/svelte';

	interface Props {
		section: SectionMeta;
		scenario: FinancialScenarioInput;
		analysis: FinancialAnalysisResult;
		isDark: boolean;
		onOpenMobileNav: () => void;
		onJumpOverview: () => void;
		onSaveLocal: () => void;
		onExportJson: () => void;
		onImportJson: (file: File) => void;
		onResetPreset: () => void;
		onToggleTheme: () => void;
	}

	let {
		section,
		scenario,
		analysis,
		isDark,
		onOpenMobileNav,
		onJumpOverview,
		onSaveLocal,
		onExportJson,
		onImportJson,
		onResetPreset,
		onToggleTheme
	}: Props = $props();

	let fileInputEl: HTMLInputElement | undefined = $state();

	function handleFileChange(event: Event) {
		const target = event.currentTarget as HTMLInputElement;
		const file = target.files?.[0];
		if (file) {
			onImportJson(file);
			target.value = '';
		}
	}
</script>

<header class="sticky top-0 z-20 flex h-14 shrink-0 items-center justify-between gap-3 border-b bg-card px-4 sm:px-6">
	<div class="flex min-w-0 items-center gap-3">
		<button
			type="button"
			class="rounded-md p-1.5 text-muted-foreground hover:bg-muted hover:text-foreground lg:hidden"
			aria-label="Mở menu điều hướng"
			onclick={onOpenMobileNav}
		>
			<Menu class="size-5" aria-hidden="true" />
		</button>

		<div class="min-w-0">
			<div class="flex items-center gap-2">
				<h1 class="truncate text-sm font-semibold tracking-tight text-foreground sm:text-base">
					{section.title}
				</h1>
				<span
					class="hidden shrink-0 items-center gap-1 rounded-full border bg-muted px-2.5 py-0.5 text-[11px] font-medium text-muted-foreground xl:inline-flex"
				>
					<Store class="size-3 text-primary" aria-hidden="true" />
					<span class="max-w-44 truncate">{scenario.name}</span>
				</span>
			</div>
		</div>
	</div>

	<div class="flex shrink-0 items-center gap-2">
		<!-- Live Mini Balance Pill (luôn hiển thị dù đang ở bất kỳ phân hệ nào) -->
		<button
			type="button"
			onclick={onJumpOverview}
			title="Xem chi tiết cán cân tại Tổng quan"
			class={`hidden shrink-0 whitespace-nowrap items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium transition-colors hover:opacity-90 sm:inline-flex ${
				analysis.balanceStatus === 'profit'
					? 'border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-500/30 dark:bg-emerald-500/15 dark:text-emerald-300'
					: analysis.balanceStatus === 'loss'
						? 'border-rose-200 bg-rose-50 text-rose-700 dark:border-rose-500/30 dark:bg-rose-500/15 dark:text-rose-300'
						: 'border-border bg-muted text-foreground'
			}`}
		>
			{#if analysis.balanceStatus === 'profit'}
				<ArrowUpRight class="size-3.5 shrink-0" aria-hidden="true" />
				<span class="tabular-nums">Lãi {formatCompactVND(analysis.profit)}</span>
			{:else if analysis.balanceStatus === 'loss'}
				<ArrowDownRight class="size-3.5 shrink-0" aria-hidden="true" />
				<span class="tabular-nums">Lỗ {formatCompactVND(Math.abs(analysis.profit))}</span>
			{:else}
				<span>Hòa vốn</span>
			{/if}
			{#if analysis.quantityBreakEven.breakEvenQuantity !== null}
				<span class="opacity-40">|</span>
				<span class="tabular-nums opacity-85">
					x* = {formatQuantity(Math.ceil(analysis.quantityBreakEven.breakEvenQuantity))} sp
				</span>
			{/if}
		</button>

		<Button type="button" size="sm" class="shrink-0 whitespace-nowrap" onclick={onSaveLocal}>
			<Save class="size-3.5" aria-hidden="true" />
			<span class="hidden sm:inline">Lưu kịch bản</span>
		</Button>

		<Button
			type="button"
			variant="outline"
			size="icon-sm"
			onclick={onExportJson}
			title="Xuất kịch bản JSON"
			aria-label="Xuất kịch bản JSON"
		>
			<Download class="size-4" aria-hidden="true" />
		</Button>

		<Button
			type="button"
			variant="outline"
			size="icon-sm"
			onclick={() => fileInputEl?.click()}
			title="Nhập kịch bản JSON"
			aria-label="Nhập kịch bản JSON"
		>
			<Upload class="size-4" aria-hidden="true" />
		</Button>
		<input
			bind:this={fileInputEl}
			type="file"
			accept="application/json,.json"
			class="sr-only"
			aria-label="Chọn file JSON kịch bản"
			onchange={handleFileChange}
		/>

		<Button
			type="button"
			variant="ghost"
			size="icon-sm"
			onclick={onResetPreset}
			title="Khôi phục mặc định"
			aria-label="Khôi phục mặc định"
		>
			<RotateCcw class="size-4" aria-hidden="true" />
		</Button>

		<Button
			type="button"
			variant="ghost"
			size="icon-sm"
			onclick={onToggleTheme}
			title={isDark ? 'Giao diện sáng (Sapo mặc định)' : 'Giao diện tối'}
			aria-label={isDark ? 'Chuyển sang giao diện sáng' : 'Chuyển sang giao diện tối'}
		>
			{#if isDark}
				<Sun class="size-4" aria-hidden="true" />
			{:else}
				<Moon class="size-4" aria-hidden="true" />
			{/if}
		</Button>
	</div>
</header>
