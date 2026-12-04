<script lang="ts">
	import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '#lib/components/ui/card/index.js';
	import { Label } from '#lib/components/ui/label/index.js';
	import { Slider } from '#lib/components/ui/slider/index.js';
	import {
		formatQuantity,
		formatVND,
		type FinancialAnalysisResult,
		type FinancialScenarioInput
	} from '#lib/finance';
	import { SlidersHorizontal } from '@lucide/svelte';

	interface Props {
		scenario: FinancialScenarioInput;
		analysis: FinancialAnalysisResult;
	}

	let { scenario = $bindable(), analysis }: Props = $props();

	let priceBounds = $derived.by(() => {
		const samplePrices = scenario.product.demandSamples.map((s) => s.x).filter((v) => v > 0);
		const refMin = samplePrices.length > 0 ? Math.min(...samplePrices) : scenario.product.price * 0.5;
		const refMax = samplePrices.length > 0 ? Math.max(...samplePrices) : scenario.product.price * 1.8;
		return {
			min: Math.max(10_000, Math.round((Math.min(refMin, scenario.product.price) * 0.7) / 5000) * 5000),
			max: Math.max(50_000, Math.round((Math.max(refMax, scenario.product.price) * 1.35) / 5000) * 5000)
		};
	});
</script>

<Card class="border shadow-none">
	<CardHeader class="border-b px-5 py-3.5">
		<div class="flex items-center gap-2">
			<SlidersHorizontal class="size-4 text-primary" aria-hidden="true" />
			<CardTitle class="text-sm font-semibold">Giả lập nhanh kịch bản (What-if)</CardTitle>
		</div>
		<CardDescription class="text-xs">
			Kéo thanh trượt để quan sát cán cân lợi nhuận và điểm hòa vốn thay đổi theo thời gian thực
		</CardDescription>
	</CardHeader>

	<CardContent class="grid gap-5 p-5 sm:grid-cols-2 lg:grid-cols-4">
		<!-- Giá bán p -->
		<div class="space-y-2">
			<div class="flex items-center justify-between text-xs">
				<Label for="sim-price" class="font-medium">Giá bán (p)</Label>
				<span class="font-mono font-semibold">{formatVND(scenario.product.price)}</span>
			</div>
			<Slider
				id="sim-price"
				type="single"
				min={priceBounds.min}
				max={priceBounds.max}
				step={5000}
				bind:value={scenario.product.price}
			/>
		</div>

		<!-- Sản lượng x -->
		<div class="space-y-2">
			<div class="flex items-center justify-between text-xs">
				<Label for="sim-qty" class="font-medium">
					Sản lượng (x)
					{#if scenario.product.demandMode === 'fitted'}
						<span class="text-[10px] text-muted-foreground">D(p)</span>
					{/if}
				</Label>
				<span class="font-mono font-semibold">{formatQuantity(analysis.effectiveQuantity)} sp</span>
			</div>
			<Slider
				id="sim-qty"
				type="single"
				min={10}
				max={Math.max(1000, Math.round(analysis.effectiveQuantity * 2.5))}
				step={10}
				disabled={scenario.product.demandMode === 'fitted'}
				bind:value={scenario.product.expectedQuantity}
			/>
		</div>

		<!-- Chu kỳ nhập T -->
		<div class="space-y-2">
			<div class="flex items-center justify-between text-xs">
				<Label for="sim-cycle" class="font-medium">Chu kỳ nhập (T)</Label>
				<span class="font-mono font-semibold">
					{scenario.adjustments.enabled ? `${scenario.adjustments.importCycleDays} ngày` : 'Tắt'}
				</span>
			</div>
			<Slider
				id="sim-cycle"
				type="single"
				min={1}
				max={60}
				step={1}
				disabled={!scenario.adjustments.enabled}
				bind:value={scenario.adjustments.importCycleDays}
			/>
		</div>

		<!-- Quy mô S -->
		<div class="space-y-2">
			<div class="flex items-center justify-between text-xs">
				<Label for="sim-scale" class="font-medium">Quy mô (S)</Label>
				<span class="font-mono font-semibold">
					{scenario.adjustments.enabled ? `${scenario.adjustments.operationScale.toFixed(2)}x` : '1.00x'}
				</span>
			</div>
			<Slider
				id="sim-scale"
				type="single"
				min={0.5}
				max={4}
				step={0.25}
				disabled={!scenario.adjustments.enabled}
				bind:value={scenario.adjustments.operationScale}
			/>
		</div>
	</CardContent>
</Card>
