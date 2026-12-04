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

	let targetProduct = $derived(
		scenario.products.find((p) => p.id === scenario.selectedProductId) ?? scenario.products[0] ?? null
	);

	let targetEval = $derived(
		targetProduct
			? (analysis.productResults.find((r) => r.id === targetProduct.id) ?? null)
			: null
	);

	let priceBounds = $derived.by(() => {
		if (!targetProduct) return { min: 10_000, max: 500_000 };
		const samplePrices = targetProduct.demandSamples.map((s) => s.x).filter((v) => v > 0);
		const refMin = samplePrices.length > 0 ? Math.min(...samplePrices) : targetProduct.price * 0.5;
		const refMax = samplePrices.length > 0 ? Math.max(...samplePrices) : targetProduct.price * 1.8;
		return {
			min: Math.max(10_000, Math.round((Math.min(refMin, targetProduct.price) * 0.7) / 5000) * 5000),
			max: Math.max(50_000, Math.round((Math.max(refMax, targetProduct.price) * 1.35) / 5000) * 5000)
		};
	});
</script>

<Card class="border shadow-none">
	<CardHeader class="border-b px-5 py-3.5">
		<div class="flex flex-wrap items-center justify-between gap-3">
			<div>
				<div class="flex items-center gap-2">
					<SlidersHorizontal class="size-4 text-primary" aria-hidden="true" />
					<CardTitle class="text-sm font-semibold">Giả lập nhanh kịch bản (What-if)</CardTitle>
				</div>
				<CardDescription class="text-xs">
					Kéo thanh trượt để quan sát cán cân lợi nhuận và điểm hòa vốn thay đổi theo thời gian thực
				</CardDescription>
			</div>

			{#if scenario.products.length > 1}
				<div class="flex items-center gap-2 text-xs">
					<Label for="sim-target-product" class="text-muted-foreground">Sản phẩm giả lập:</Label>
					<select
						id="sim-target-product"
						bind:value={scenario.selectedProductId}
						class="h-8 rounded-md border border-input bg-card px-2.5 text-xs font-medium text-foreground focus-visible:outline-2 focus-visible:outline-ring"
					>
						{#each scenario.products as prod (prod.id)}
							<option value={prod.id}>{prod.sku} — {prod.name}</option>
						{/each}
					</select>
				</div>
			{/if}
		</div>
	</CardHeader>

	<CardContent class="grid gap-5 p-5 sm:grid-cols-2 lg:grid-cols-4">
		{#if targetProduct}
			<!-- Giá bán p_i -->
			<div class="space-y-2">
				<div class="flex items-center justify-between text-xs">
					<Label for="sim-price" class="font-medium">Giá bán ({targetProduct.sku})</Label>
					<span class="tabular-nums font-semibold">{formatVND(targetProduct.price)}</span>
				</div>
				<Slider
					id="sim-price"
					type="single"
					min={priceBounds.min}
					max={priceBounds.max}
					step={5000}
					bind:value={targetProduct.price}
				/>
			</div>

			<!-- Sản lượng x_i -->
			<div class="space-y-2">
				<div class="flex items-center justify-between text-xs">
					<Label for="sim-qty" class="font-medium">
						Sản lượng ({targetProduct.sku})
						{#if targetProduct.demandMode === 'fitted'}
							<span class="text-[10px] text-primary">D(p)</span>
						{/if}
					</Label>
					<span class="tabular-nums font-semibold">
						{formatQuantity(Math.round(targetEval?.effectiveQuantity ?? targetProduct.expectedQuantity))} sp
					</span>
				</div>
				<Slider
					id="sim-qty"
					type="single"
					min={5}
					max={Math.max(500, Math.round((targetEval?.effectiveQuantity ?? 200) * 2.5))}
					step={5}
					disabled={targetProduct.demandMode === 'fitted'}
					bind:value={targetProduct.expectedQuantity}
				/>
			</div>
		{/if}

		<!-- Chu kỳ nhập T -->
		<div class="space-y-2">
			<div class="flex items-center justify-between text-xs">
				<Label for="sim-cycle" class="font-medium">Chu kỳ nhập (T)</Label>
				<span class="tabular-nums font-semibold">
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
				<span class="tabular-nums font-semibold">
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
