<script lang="ts">
	import { onMount } from 'svelte';
	import { Alert, AlertDescription } from '#lib/components/ui/alert/index.js';
	import { Tabs, TabsContent, TabsList, TabsTrigger } from '#lib/components/ui/tabs/index.js';
	import AlgorithmInspector from '#lib/components/AlgorithmInspector.svelte';
	import BalanceHeader from '#lib/components/BalanceHeader.svelte';
	import BreakEvenChart from '#lib/components/BreakEvenChart.svelte';
	import CostBreakdownChart from '#lib/components/CostBreakdownChart.svelte';
	import InputPanel from '#lib/components/InputPanel.svelte';
	import SummaryCards from '#lib/components/SummaryCards.svelte';
	import WhatIfSimulator from '#lib/components/WhatIfSimulator.svelte';
	import {
		analyzeFinancialBalance,
		clonePlain,
		clonePreset,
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

	let scenario: FinancialScenarioInput = $state(clonePreset(PRESET_SCENARIOS[0].id));
	let savedScenarios: FinancialScenarioInput[] = $state([]);
	let statusNotice: string | null = $state(null);
	let isDark: boolean = $state(false);

	// Toàn bộ tính toán chạy qua module TypeScript thuần (zero logic trong Svelte)
	let analysis = $derived(analyzeFinancialBalance(scenario));

	function showNotice(message: string) {
		statusNotice = message;
		setTimeout(() => {
			if (statusNotice === message) statusNotice = null;
		}, 3500);
	}

	function applyTheme(dark: boolean) {
		isDark = dark;
		const root = document.documentElement;
		root.classList.toggle('dark', dark);
		root.classList.toggle('light', !dark);
		window.localStorage.setItem('financial-balance-theme', dark ? 'dark' : 'light');
	}

	onMount(() => {
		savedScenarios = loadSavedScenarios();
		const storedTheme = window.localStorage.getItem('financial-balance-theme');
		const media = window.matchMedia('(prefers-color-scheme: dark)');

		if (storedTheme === 'dark' || storedTheme === 'light') {
			applyTheme(storedTheme === 'dark');
		} else {
			applyTheme(media.matches);
		}

		const handleSystemChange = (event: MediaQueryListEvent) => {
			if (!window.localStorage.getItem('financial-balance-theme')) {
				applyTheme(event.matches);
			}
		};
		media.addEventListener('change', handleSystemChange);
		return () => media.removeEventListener('change', handleSystemChange);
	});

	function handleSelectPreset(presetId: string) {
		scenario = clonePreset(presetId);
		showNotice(`Đã tải mô hình mẫu "${scenario.name}".`);
	}

	function handleLoadSaved(saved: FinancialScenarioInput) {
		scenario = clonePlain(saved);
		showNotice(`Đã mở kịch bản đã lưu "${saved.name}".`);
	}

	function handleSaveLocal() {
		const isPreset = PRESET_SCENARIOS.some((p) => p.id === scenario.id);
		if (isPreset) {
			scenario = {
				...clonePlain(scenario),
				id: `local-${Date.now()}`
			};
		}
		savedScenarios = saveScenarioLocally(scenario);
		showNotice(`Đã lưu kịch bản "${scenario.name}" vào trình duyệt (localStorage).`);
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
		const matchingPreset = PRESET_SCENARIOS.find(
			(p) => p.id === scenario.id || p.businessType === scenario.businessType
		);
		scenario = clonePreset(matchingPreset?.id ?? PRESET_SCENARIOS[0].id);
		showNotice('Đã khôi phục thông số về mặc định.');
	}

	function handleApplyOptimalPrice(optimalPrice: number) {
		scenario.product.price = optimalPrice;
		showNotice(`Đã áp dụng mức giá bán tối ưu p* = ${optimalPrice.toLocaleString('vi-VN')} ₫.`);
	}
</script>

<BalanceHeader
	activeScenario={scenario}
	{savedScenarios}
	{isDark}
	onSelectPreset={handleSelectPreset}
	onLoadSaved={handleLoadSaved}
	onSaveLocal={handleSaveLocal}
	onDeleteSaved={handleDeleteSaved}
	onExportJson={handleExportJson}
	onImportJson={handleImportJson}
	onResetPreset={handleResetPreset}
	onToggleTheme={() => applyTheme(!isDark)}
/>

<main class="mx-auto max-w-[1440px] space-y-5 px-4 py-5 sm:px-6">
	{#if statusNotice}
		<Alert role="status" aria-live="polite" class="py-2.5">
			<AlertDescription class="text-xs">{statusNotice}</AlertDescription>
		</Alert>
	{/if}

	<!-- 4 THẺ KPI TỔNG QUAN -->
	<SummaryCards {scenario} {analysis} />

	<!-- THANH TRƯỢT GIẢ LẬP NHANH -->
	<WhatIfSimulator bind:scenario {analysis} />

	<!-- BỐ CỤC CHÍNH 2 CỘT: NHẬP LIỆU (TRÁI) + PHÂN TÍCH & BIỂU ĐỒ (PHẢI) -->
	<div class="grid items-start gap-5 xl:grid-cols-[430px_1fr]">
		<InputPanel bind:scenario {analysis} />

		<section aria-label="Kết quả phân tích và biểu đồ" class="min-w-0 space-y-4">
			<Tabs value="charts" class="w-full">
				<TabsList class="grid w-full grid-cols-3 sm:w-fit">
					<TabsTrigger value="charts" class="text-xs">Biểu đồ Cán cân</TabsTrigger>
					<TabsTrigger value="breakdown" class="text-xs">Chi phí & Độ nhạy</TabsTrigger>
					<TabsTrigger value="algorithms" class="text-xs">Chi tiết Phương pháp tính</TabsTrigger>
				</TabsList>

				<TabsContent value="charts" class="mt-4">
					<BreakEvenChart
						{scenario}
						{analysis}
						onApplyOptimalPrice={handleApplyOptimalPrice}
					/>
				</TabsContent>

				<TabsContent value="breakdown" class="mt-4">
					<CostBreakdownChart {analysis} />
				</TabsContent>

				<TabsContent value="algorithms" class="mt-4">
					<AlgorithmInspector {analysis} />
				</TabsContent>
			</Tabs>
		</section>
	</div>
</main>
