<script lang="ts">
	import { Button } from '#lib/components/ui/button/index.js';
	import type { FinancialScenarioInput } from '#lib/finance';
	import type { SectionMeta } from './nav-types.js';
	import {
		BarChart3,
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
		isDark: boolean;
		onOpenMobileNav: () => void;
		onOpenReports: () => void;
		onSaveLocal: () => void;
		onExportJson: () => void;
		onImportJson: (file: File) => void;
		onResetPreset: () => void;
		onToggleTheme: () => void;
	}

	let {
		section,
		scenario,
		isDark,
		onOpenMobileNav,
		onOpenReports,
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

		<div class="flex min-w-0 items-center gap-2.5">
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

	<div class="flex shrink-0 items-center gap-2">
		{#if section.id !== 'reports'}
			<Button
				type="button"
				variant="secondary"
				size="sm"
				class="hidden shrink-0 whitespace-nowrap sm:inline-flex"
				onclick={onOpenReports}
			>
				<BarChart3 class="size-3.5" aria-hidden="true" />
				<span>Xem Báo cáo</span>
			</Button>
		{/if}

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
