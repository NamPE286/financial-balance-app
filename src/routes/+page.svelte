<script lang="ts">
	import { onMount } from 'svelte';
	import { CircleCheck } from '@lucide/svelte';
	import CostsLedgerView from '#lib/components/CostsLedgerView.svelte';
	import InventoryScaleView from '#lib/components/InventoryScaleView.svelte';
	import OverviewView from '#lib/components/OverviewView.svelte';
	import ProductDetailView from '#lib/components/ProductDetailView.svelte';
	import ProductsPricingView from '#lib/components/ProductsPricingView.svelte';
	import ReportsView from '#lib/components/ReportsView.svelte';
	import SapoSidebar from '#lib/components/SapoSidebar.svelte';
	import SapoTopbar from '#lib/components/SapoTopbar.svelte';
	import { APP_SECTIONS, type AppSection } from '#lib/components/nav-types.js';
	import {
		analyzeFinancialBalance,
		clonePlain,
		clonePreset,
		createBlankScenario,
		PRESET_SCENARIOS,
		type FinancialScenarioInput
	} from '#lib/finance';
	import {
		deleteLocalScenario,
		exportScenarioAsJson,
		loadSavedScenarios,
		parseScenarioFromJson,
		saveScenarioLocally
	} from '#lib/storage/scenarios.js';

	let activeSection: AppSection = $state('overview');
	let mobileNavOpen: boolean = $state(false);
	let scenario: FinancialScenarioInput = $state(createBlankScenario());
	let savedScenarios: FinancialScenarioInput[] = $state([]);
	let statusNotice: string | null = $state(null);
	let isDark: boolean = $state(false);

	// Toàn bộ tính toán chỉ dùng ở trang Báo cáo & Trang Thông tin sản phẩm (thuần TypeScript)
	let analysis = $derived(analyzeFinancialBalance(scenario));
	let currentSectionMeta = $derived(
		APP_SECTIONS.find((s) => s.id === activeSection) ?? APP_SECTIONS[0]
	);

	function showNotice(message: string) {
		statusNotice = message;
		setTimeout(() => {
			if (statusNotice === message) statusNotice = null;
		}, 3500);
	}

	function applyTheme(dark: boolean, persist = true) {
		isDark = dark;
		const root = document.documentElement;
		root.classList.toggle('dark', dark);
		root.classList.toggle('light', !dark);
		if (persist) {
			window.localStorage.setItem('financial-balance-theme', dark ? 'dark' : 'light');
		}
	}

	onMount(() => {
		savedScenarios = loadSavedScenarios();
		const storedTheme = window.localStorage.getItem('financial-balance-theme');
		applyTheme(storedTheme === 'dark', false);
	});

	function handleCreateBlank() {
		scenario = createBlankScenario();
		activeSection = 'overview';
		showNotice('Đã tạo cửa hàng mới (chưa có dữ liệu).');
	}

	function handleSelectPreset(presetId: string) {
		scenario = clonePreset(presetId);
		showNotice(`Đã nạp dữ liệu mẫu "${scenario.name}".`);
	}

	function handleLoadSaved(saved: FinancialScenarioInput) {
		scenario = clonePlain(saved);
		showNotice(`Đã mở kịch bản đã lưu "${saved.name}".`);
	}

	function handleSaveLocal() {
		const isPreset = PRESET_SCENARIOS.some((p) => p.id === scenario.id);
		if (isPreset || scenario.businessType === 'blank') {
			scenario = {
				...clonePlain(scenario),
				id: `local-${Date.now()}`,
				businessType: 'custom'
			};
		}
		savedScenarios = saveScenarioLocally(scenario);
		showNotice(`Đã lưu kịch bản "${scenario.name}" trên thiết bị này.`);
	}

	function handleDeleteSaved(id: string) {
		savedScenarios = deleteLocalScenario(id);
		showNotice('Đã xóa kịch bản khỏi thiết bị này.');
	}

	function handleExportJson() {
		const json = exportScenarioAsJson(scenario);
		const blob = new Blob([json], { type: 'application/json' });
		const url = URL.createObjectURL(blob);
		const anchor = document.createElement('a');
		anchor.href = url;
		anchor.download = `${scenario.id || 'kich-ban-tai-chinh'}.json`;
		anchor.click();
		URL.revokeObjectURL(url);
		showNotice('Đã xuất file JSON.');
	}

	async function handleImportJson(file: File) {
		try {
			const text = await file.text();
			scenario = parseScenarioFromJson(text);
			showNotice(`Đã nhập kịch bản "${scenario.name}" thành công.`);
		} catch (err) {
			showNotice(err instanceof Error ? err.message : 'Không thể đọc file JSON.');
		}
	}

	function handleResetPreset() {
		if (scenario.businessType === 'blank') {
			scenario = createBlankScenario();
			showNotice('Đã làm mới kịch bản trống.');
			return;
		}
		const matchingPreset = PRESET_SCENARIOS.find(
			(p) => p.id === scenario.id || p.businessType === scenario.businessType
		);
		scenario = matchingPreset ? clonePreset(matchingPreset.id) : createBlankScenario();
		showNotice('Đã khôi phục thông số về mặc định.');
	}

	function handleApplyOptimalPrice(optimalPrice: number) {
		const target =
			scenario.products.find((p) => p.id === scenario.selectedProductId) ?? scenario.products[0];
		if (!target) return;
		target.price = optimalPrice;
		showNotice(
			`Đã cập nhật giá bán "${target.name}" thành ${optimalPrice.toLocaleString('vi-VN')} ₫.`
		);
	}

	function handleOpenProductDetail(productId: string) {
		scenario.selectedProductId = productId;
		activeSection = 'product-detail';
	}
</script>

<div class="min-h-screen bg-background text-foreground">
	<SapoSidebar
		{activeSection}
		activeScenario={scenario}
		{savedScenarios}
		mobileOpen={mobileNavOpen}
		onSelectSection={(sec) => (activeSection = sec)}
		onCreateBlank={handleCreateBlank}
		onSelectPreset={handleSelectPreset}
		onLoadSaved={handleLoadSaved}
		onDeleteSaved={handleDeleteSaved}
		onCloseMobile={() => (mobileNavOpen = false)}
	/>

	<!-- Offset đúng w-60 (240px) trên desktop cho Fixed Sidebar -->
	<div class="flex min-h-screen min-w-0 flex-col lg:pl-60">
		<SapoTopbar
			section={currentSectionMeta}
			{scenario}
			{isDark}
			onOpenMobileNav={() => (mobileNavOpen = true)}
			onOpenReports={() => (activeSection = 'reports')}
			onSaveLocal={handleSaveLocal}
			onExportJson={handleExportJson}
			onImportJson={handleImportJson}
			onResetPreset={handleResetPreset}
			onToggleTheme={() => applyTheme(!isDark, true)}
		/>

		<main class="mx-auto w-full max-w-[1360px] flex-1 space-y-4 p-4 sm:p-6">

			{#if activeSection === 'overview'}
				<OverviewView
					bind:scenario
					onNavigate={(sec) => (activeSection = sec)}
					onSelectPreset={handleSelectPreset}
				/>
			{:else if activeSection === 'products'}
				<ProductsPricingView
					bind:scenario
					onOpenProductDetail={handleOpenProductDetail}
				/>
			{:else if activeSection === 'product-detail'}
				<ProductDetailView
					bind:scenario
					onBackToProducts={() => (activeSection = 'products')}
				/>
			{:else if activeSection === 'costs'}
				<CostsLedgerView bind:scenario />
			{:else if activeSection === 'inventory'}
				<InventoryScaleView
					bind:scenario
					onOpenProductDetail={handleOpenProductDetail}
				/>
			{:else if activeSection === 'reports'}
				<ReportsView
					bind:scenario
					{analysis}
					onOpenProductDetail={handleOpenProductDetail}
					onGoToOverview={() => (activeSection = 'overview')}
					onApplyOptimalPrice={handleApplyOptimalPrice}
				/>
			{/if}
		</main>
	</div>

	<!-- Toast thông báo (không đẩy layout) -->
	<div class="pointer-events-none fixed right-4 bottom-4 z-50 flex max-w-sm flex-col gap-2" aria-live="polite">
		{#if statusNotice}
			<div
				role="status"
				class="pointer-events-auto flex items-start gap-2.5 rounded-lg border bg-card px-4 py-3 text-xs font-medium text-foreground shadow-lg"
			>
				<CircleCheck class="mt-px size-4 shrink-0 text-profit" aria-hidden="true" />
				<span>{statusNotice}</span>
			</div>
		{/if}
	</div>
</div>
