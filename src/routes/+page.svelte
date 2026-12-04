<script lang="ts">
	import { onMount } from 'svelte';
	import { Alert, AlertDescription } from '#lib/components/ui/alert/index.js';
	import AlgorithmInspector from '#lib/components/AlgorithmInspector.svelte';
	import CostBreakdownChart from '#lib/components/CostBreakdownChart.svelte';
	import CostsLedgerView from '#lib/components/CostsLedgerView.svelte';
	import InventoryScaleView from '#lib/components/InventoryScaleView.svelte';
	import OverviewView from '#lib/components/OverviewView.svelte';
	import ProductsPricingView from '#lib/components/ProductsPricingView.svelte';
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
	// Dữ liệu ban đầu trống để demo; người dùng tự thêm hoặc chọn Prefill dữ liệu mẫu
	let scenario: FinancialScenarioInput = $state(createBlankScenario());
	let savedScenarios: FinancialScenarioInput[] = $state([]);
	let statusNotice: string | null = $state(null);
	let isDark: boolean = $state(false);

	// Toàn bộ tính toán chạy qua module TypeScript thuần (zero logic trong Svelte)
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
		showNotice('Đã tạo kịch bản trống mới sẵn sàng demo.');
	}

	function handleSelectPreset(presetId: string) {
		scenario = clonePreset(presetId);
		showNotice(`Đã nạp dữ liệu mẫu (Prefill): "${scenario.name}".`);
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
		showNotice(`Đã lưu kịch bản "${scenario.name}" vào bộ nhớ local.`);
	}

	function handleDeleteSaved(id: string) {
		savedScenarios = deleteLocalScenario(id);
		showNotice('Đã xóa kịch bản khỏi bộ nhớ local.');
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
		showNotice('Đã xuất file JSON cấu hình kịch bản.');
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
			`Đã áp dụng mức giá bán tối ưu p* = ${optimalPrice.toLocaleString('vi-VN')} ₫ cho "${target.name}".`
		);
	}

	function handleOpenProductBatches(productId: string) {
		scenario.selectedProductId = productId;
		activeSection = 'products';
	}
</script>

<div class="flex min-h-screen bg-background text-foreground">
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

	<div class="flex min-w-0 flex-1 flex-col">
		<SapoTopbar
			section={currentSectionMeta}
			{scenario}
			{analysis}
			{isDark}
			onOpenMobileNav={() => (mobileNavOpen = true)}
			onJumpOverview={() => (activeSection = 'overview')}
			onSaveLocal={handleSaveLocal}
			onExportJson={handleExportJson}
			onImportJson={handleImportJson}
			onResetPreset={handleResetPreset}
			onToggleTheme={() => applyTheme(!isDark, true)}
		/>

		<main class="mx-auto w-full max-w-[1360px] flex-1 space-y-4 p-4 sm:p-6">
			{#if statusNotice}
				<Alert role="status" aria-live="polite" class="border-primary/30 bg-card py-2.5">
					<AlertDescription class="text-xs font-medium">{statusNotice}</AlertDescription>
				</Alert>
			{/if}

			{#if activeSection === 'overview'}
				<OverviewView
					bind:scenario
					{analysis}
					onNavigate={(sec) => (activeSection = sec)}
					onSelectPreset={handleSelectPreset}
					onApplyOptimalPrice={handleApplyOptimalPrice}
				/>
			{:else if activeSection === 'products'}
				<ProductsPricingView
					bind:scenario
					{analysis}
					onApplyOptimalPrice={handleApplyOptimalPrice}
				/>
			{:else if activeSection === 'costs'}
				<CostsLedgerView
					bind:scenario
					{analysis}
					onOpenProducts={() => (activeSection = 'products')}
				/>
			{:else if activeSection === 'inventory'}
				<InventoryScaleView
					bind:scenario
					{analysis}
					onOpenProductBatches={handleOpenProductBatches}
				/>
			{:else if activeSection === 'reports'}
				<CostBreakdownChart {analysis} />
			{:else if activeSection === 'algorithms'}
				<AlgorithmInspector {analysis} />
			{/if}
		</main>
	</div>
</div>
