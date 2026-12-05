<script lang="ts">
	import { PRESET_SCENARIOS, type FinancialScenarioInput } from '#lib/finance';
	import { APP_SECTIONS, type AppSection } from './nav-types.js';
	import {
		BarChart3,
		Box,
		FilePlus2,
		LayoutDashboard,
		Package,
		ReceiptText,
		Scale,
		Sparkles,
		Trash2,
		Warehouse,
		X
	} from '@lucide/svelte';

	interface Props {
		activeSection: AppSection;
		activeScenario: FinancialScenarioInput;
		savedScenarios: FinancialScenarioInput[];
		mobileOpen: boolean;
		onSelectSection: (section: AppSection) => void;
		onCreateBlank: () => void;
		onSelectPreset: (presetId: string) => void;
		onLoadSaved: (scenario: FinancialScenarioInput) => void;
		onDeleteSaved: (id: string) => void;
		onCloseMobile: () => void;
	}

	let {
		activeSection,
		activeScenario,
		savedScenarios,
		mobileOpen,
		onSelectSection,
		onCreateBlank,
		onSelectPreset,
		onLoadSaved,
		onDeleteSaved,
		onCloseMobile
	}: Props = $props();

	const operationItems = APP_SECTIONS.filter((s) => s.group === 'operations' && s.showInSidebar);
	const reportItems = APP_SECTIONS.filter((s) => s.group === 'reports' && s.showInSidebar);

	function pickSection(section: AppSection) {
		onSelectSection(section);
		onCloseMobile();
	}

	function pickBlank() {
		onCreateBlank();
		onCloseMobile();
	}

	function pickPreset(presetId: string) {
		onSelectPreset(presetId);
		onCloseMobile();
	}

	function pickSaved(saved: FinancialScenarioInput) {
		onLoadSaved(saved);
		onCloseMobile();
	}
</script>

{#if mobileOpen}
	<button
		type="button"
		aria-label="Đóng thanh điều hướng"
		class="fixed inset-0 z-30 bg-black/50 lg:hidden"
		onclick={onCloseMobile}
	></button>
{/if}

<!-- Fixed Sidebar trên desktop (h-dvh cố định khi cuộn nội dung chính) -->
<aside
	class={`fixed inset-y-0 left-0 z-40 flex h-dvh w-60 flex-col bg-sidebar text-sidebar-foreground transition-transform duration-200 lg:translate-x-0 ${
		mobileOpen ? 'translate-x-0' : '-translate-x-full'
	}`}
>
	<!-- Brand Header -->
	<div class="flex h-14 shrink-0 items-center justify-between border-b border-sidebar-border px-4">
		<div class="flex items-center gap-2.5">
			<div
				class="flex size-8 items-center justify-center rounded-lg bg-sidebar-primary text-sidebar-primary-foreground shadow-xs"
			>
				<Scale class="size-4.5" aria-hidden="true" />
			</div>
			<div class="leading-tight">
				<div class="text-sm font-bold tracking-tight text-white">FinBalance</div>
				<div class="text-[10px] font-medium tracking-wide text-slate-400">
					QUẢN LÝ TÀI CHÍNH POS
				</div>
			</div>
		</div>

		<button
			type="button"
			class="rounded-md p-1 text-slate-400 hover:bg-sidebar-accent hover:text-white lg:hidden"
			aria-label="Đóng menu"
			onclick={onCloseMobile}
		>
			<X class="size-4" aria-hidden="true" />
		</button>
	</div>

	<!-- Primary Navigation -->
	<nav aria-label="Điều hướng chính" class="flex-1 space-y-5 overflow-y-auto px-2.5 py-4">
		<div>
			<div class="mb-1.5 px-2.5 text-[10px] font-semibold tracking-wider text-slate-400 uppercase">
				Quản lý & Nhập liệu
			</div>
			<ul class="space-y-0.5">
				{#each operationItems as item (item.id)}
					{@const isActive =
						activeSection === item.id ||
						(item.id === 'products' && activeSection === 'product-detail')}
					<li>
						<button
							type="button"
							aria-current={isActive ? 'page' : undefined}
							onclick={() => pickSection(item.id)}
							class={`relative flex w-full items-center gap-2.5 rounded-md px-2.5 py-2 text-left text-[13px] font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sidebar-ring ${
								isActive
									? 'bg-sidebar-primary text-white shadow-xs'
									: 'text-sidebar-foreground hover:bg-sidebar-accent hover:text-white'
							}`}
						>
							{#if isActive}
								<span
									class="absolute inset-y-1.5 left-0 w-1 rounded-r bg-white"
									aria-hidden="true"
								></span>
							{/if}

							{#if item.id === 'overview'}
								<LayoutDashboard class="size-4 shrink-0" aria-hidden="true" />
							{:else if item.id === 'products'}
								<Package class="size-4 shrink-0" aria-hidden="true" />
							{:else if item.id === 'product-detail'}
								<Box class="size-4 shrink-0" aria-hidden="true" />
							{:else if item.id === 'costs'}
								<ReceiptText class="size-4 shrink-0" aria-hidden="true" />
							{:else}
								<Warehouse class="size-4 shrink-0" aria-hidden="true" />
							{/if}
							<span class="truncate">{item.label}</span>
						</button>
					</li>
				{/each}
			</ul>
		</div>

		<div>
			<div class="mb-1.5 px-2.5 text-[10px] font-semibold tracking-wider text-slate-400 uppercase">
				Tính toán & Phân tích
			</div>
			<ul class="space-y-0.5">
				{#each reportItems as item (item.id)}
					{@const isActive = activeSection === item.id}
					<li>
						<button
							type="button"
							aria-current={isActive ? 'page' : undefined}
							onclick={() => pickSection(item.id)}
							class={`relative flex w-full items-center gap-2.5 rounded-md px-2.5 py-2 text-left text-[13px] font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sidebar-ring ${
								isActive
									? 'bg-sidebar-primary text-white shadow-xs'
									: 'text-sidebar-foreground hover:bg-sidebar-accent hover:text-white'
							}`}
						>
							{#if isActive}
								<span
									class="absolute inset-y-1.5 left-0 w-1 rounded-r bg-white"
									aria-hidden="true"
								></span>
							{/if}
							<BarChart3 class="size-4 shrink-0" aria-hidden="true" />
							<span class="truncate">{item.label}</span>
						</button>
					</li>
				{/each}
			</ul>
		</div>

		<!-- Dữ liệu demo trống + Prefill dữ liệu mẫu -->
		<div class="border-t border-sidebar-border pt-4">
			<div class="mb-1.5 px-2.5 text-[10px] font-semibold tracking-wider text-slate-400 uppercase">
				Demo & Prefill dữ liệu mẫu
			</div>

			<button
				type="button"
				onclick={pickBlank}
				class={`mb-1.5 flex w-full items-center gap-2 rounded-md border border-dashed border-slate-600 px-2.5 py-1.5 text-left text-xs font-medium transition-colors ${
					activeScenario.businessType === 'blank'
						? 'bg-sidebar-accent text-white'
						: 'text-slate-200 hover:bg-sidebar-accent/70 hover:text-white'
				}`}
			>
				<FilePlus2 class="size-3.5 shrink-0 text-emerald-400" aria-hidden="true" />
				<span class="truncate">Kịch bản trống (Demo)</span>
			</button>

			<ul class="space-y-0.5">
				{#each PRESET_SCENARIOS as preset (preset.id)}
					{@const selected = activeScenario.id === preset.id}
					<li>
						<button
							type="button"
							onclick={() => pickPreset(preset.id)}
							class={`flex w-full items-center gap-2 rounded-md px-2.5 py-1.5 text-left text-xs transition-colors ${
								selected
									? 'bg-sidebar-accent font-semibold text-white'
									: 'text-slate-300 hover:bg-sidebar-accent/70 hover:text-white'
							}`}
						>
							<Sparkles
								class={`size-3.5 shrink-0 ${selected ? 'text-sky-400' : 'text-slate-400'}`}
								aria-hidden="true"
							/>
							<span class="truncate">{preset.name}</span>
						</button>
					</li>
				{/each}
			</ul>

			{#if savedScenarios.length > 0}
				<div class="mt-4 mb-1.5 px-2.5 text-[10px] font-semibold tracking-wider text-slate-400 uppercase">
					Kịch bản đã lưu (Local)
				</div>
				<ul class="space-y-0.5">
					{#each savedScenarios as saved (saved.id)}
						{@const selected = activeScenario.id === saved.id}
						<li class="flex items-center gap-1">
							<button
								type="button"
								onclick={() => pickSaved(saved)}
								class={`flex min-w-0 flex-1 items-center gap-2 rounded-md px-2.5 py-1.5 text-left text-xs transition-colors ${
									selected
										? 'bg-sidebar-accent font-semibold text-white'
										: 'text-slate-300 hover:bg-sidebar-accent/70 hover:text-white'
								}`}
							>
								<span
									class={`size-1.5 shrink-0 rounded-full ${selected ? 'bg-sky-400' : 'bg-slate-500'}`}
									aria-hidden="true"
								></span>
								<span class="truncate">{saved.name}</span>
							</button>
							<button
								type="button"
								class="rounded p-1 text-slate-400 hover:bg-rose-500/20 hover:text-rose-300"
								aria-label={`Xóa kịch bản ${saved.name}`}
								onclick={() => onDeleteSaved(saved.id)}
							>
								<Trash2 class="size-3" aria-hidden="true" />
							</button>
						</li>
					{/each}
				</ul>
			{/if}
		</div>
	</nav>

	<!-- Footer Badge -->
	<div class="shrink-0 border-t border-sidebar-border px-4 py-3 text-[11px] text-slate-400">
		<div class="flex items-center justify-between">
			<span>Chạy 100% Local</span>
			<span class="inline-flex items-center gap-1 text-emerald-400">
				<span class="size-1.5 rounded-full bg-emerald-400"></span>
				Sẵn sàng
			</span>
		</div>
	</div>
</aside>
