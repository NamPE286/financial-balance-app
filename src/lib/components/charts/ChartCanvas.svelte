<script lang="ts">
	import { onMount, untrack } from 'svelte';
	import { Chart, type ChartConfiguration } from 'chart.js';
	import { ensureChartSetup, readChartTheme, type ChartTheme } from './chart-theme.js';

	/**
	 * Khung vẽ Chart.js dùng chung: tự dựng lại khi dữ liệu hoặc giao diện sáng/tối thay đổi.
	 * `build` nhận bảng màu hiện tại và trả về cấu hình Chart.js (dữ liệu thuần, không proxy).
	 */
	interface Props {
		build: (theme: ChartTheme) => ChartConfiguration;
		label: string;
		class?: string;
	}

	let { build, label, class: className = 'h-72' }: Props = $props();

	let canvas: HTMLCanvasElement | undefined = $state();
	let theme: ChartTheme | null = $state.raw(null);
	let chart: Chart | null = null;
	let chartType: string | null = null;

	onMount(() => {
		ensureChartSetup();
		theme = readChartTheme();
		const observer = new MutationObserver(() => {
			theme = readChartTheme();
		});
		observer.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
		return () => {
			observer.disconnect();
			chart?.destroy();
			chart = null;
		};
	});

	$effect(() => {
		if (!theme || !canvas) return;
		const config = build(theme);
		const target = canvas;
		untrack(() => {
			if (chart && chartType === config.type) {
				chart.data = config.data;
				chart.options = config.options ?? {};
				chart.update();
			} else {
				chart?.destroy();
				chart = new Chart(target, config);
				chartType = config.type;
			}
		});
	});
</script>

<div class={`relative w-full ${className}`} role="img" aria-label={label}>
	<canvas bind:this={canvas}></canvas>
</div>
