import { describe, expect, it } from 'vitest';
import {
	analyzeFinancialBalance,
	clonePreset,
	createBlankScenario,
	createCostLedgerItem,
	createImportBatch,
	createProductItem,
	evaluatePortfolioCosts,
	forecastProductInventory,
	PRESET_SCENARIOS
} from './index';

describe('Multi-Product, Per-Product T/Q/S, Auto-Uncertainty & Large Prefills', () => {
	it('handles empty blank demo scenario cleanly without errors', () => {
		const blank = createBlankScenario();
		const res = analyzeFinancialBalance(blank);

		expect(res.isEmptyDemo).toBe(true);
		expect(res.activeProductCount).toBe(0);
		expect(res.revenue).toBe(0);
		expect(res.costs.total).toBe(0);
		expect(res.profit).toBe(0);
		expect(res.quantityBreakEven.breakEvenQuantity).toBeNull();
	});

	it('provides rich prefill presets (5 products, 50-100 vouchers, 50-100 import batches) with exact break-even P(X*) ≈ 0', () => {
		for (const preset of PRESET_SCENARIOS) {
			const input = clonePreset(preset.id);
			const result = analyzeFinancialBalance(input);

			expect(input.products.length).toBe(5);
			expect(input.costItems.length).toBeGreaterThanOrEqual(50);
			expect(input.costItems.length).toBeLessThanOrEqual(100);
			expect(result.inventorySummary.totalImportBatches).toBeGreaterThanOrEqual(50);
			expect(result.inventorySummary.totalImportBatches).toBeLessThanOrEqual(100);
			expect(result.quantityBreakEven.status).toBe('reachable');
			expect(result.quantityBreakEven.breakEvenQuantity).not.toBeNull();

			const xStar = result.quantityBreakEven.breakEvenQuantity!;
			const sumProductBE = result.productResults.reduce(
				(acc, p) => acc + (p.breakEvenQuantity ?? 0),
				0
			);
			expect(sumProductBE).toBeCloseTo(xStar, 4);

			const snapAtBE = {
				productVolumes: input.products.map((prod, idx) => ({
					product: prod,
					quantity: result.productResults[idx].breakEvenQuantity ?? 0,
					price: prod.price
				}))
			};
			const revAtBE = snapAtBE.productVolumes.reduce(
				(acc, item) => acc + item.quantity * item.price,
				0
			);
			const costAtBE = evaluatePortfolioCosts(input, snapAtBE).total;
			expect(Math.abs(revAtBE - costAtBE)).toBeLessThan(300);
		}
	});

	it('auto-calculates per-product uncertainty from batch unit-cost variance & demand RMSE', () => {
		const retail = clonePreset('preset-retail');
		const result = analyzeFinancialBalance(retail);

		for (const prod of result.productResults) {
			expect(prod.uncertainty.pricePercent).toBeGreaterThan(0);
			expect(prod.uncertainty.quantityPercent).toBeGreaterThan(0);
			expect(prod.uncertainty.unitCostPercent).toBeGreaterThan(0);
			expect(prod.uncertainty.contributionError.rssAbsoluteError).toBeGreaterThan(0);
		}

		expect(result.autoUncertainty.weightedUnitCostPercent).toBeGreaterThan(0);
		expect(result.errorPropagation.rssAbsoluteError).toBeGreaterThan(0);
	});

	it('respects per-product T, Q, S adjustment factors independently', () => {
		const blank = createBlankScenario();
		const p1 = createProductItem(0, {
			name: 'SP Scale Test',
			price: 300_000,
			unitCost: 150_000,
			stockQuantity: 0,
			expectedQuantity: 100
		});
		p1.adjustments = { enabled: true, importCycleDays: 10, batchQuantity: 50, operationScale: 1.0 };
		blank.products = [p1];
		blank.costItems = [
			createCostLedgerItem(0, {
				name: 'Thuê điểm bán',
				group: 'C',
				basis: 'fixed',
				amount: 10_000_000,
				scaleWithOperation: true
			})
		];

		const baseRes = analyzeFinancialBalance(blank);
		blank.products[0].adjustments.operationScale = 2.0;
		const scaledRes = analyzeFinancialBalance(blank);

		expect(scaledRes.costs.scaleMultiplier).toBeCloseTo(Math.pow(2, 0.85), 4);
		expect(scaledRes.costs.groupC).toBeGreaterThan(baseRes.costs.groupC);
	});

	it('predicts weighted-average cost, stockout shortage, and import cost trend accurately', () => {
		const prod = createProductItem(0, {
			name: 'Áo sơ mi',
			price: 300_000,
			unitCost: 100_000,
			stockQuantity: 50,
			expectedQuantity: 180
		});
		prod.importBatches = [
			createImportBatch(0, { date: '2026-12-01', quantity: 50, unitCost: 120_000, shippingFee: 200_000 }),
			createImportBatch(1, { date: '2026-12-15', quantity: 50, unitCost: 140_000, shippingFee: 200_000 })
		];

		const forecast = forecastProductInventory(prod, 180);
		expect(forecast.availableStock).toBe(150);
		expect(forecast.projectedEndingStock).toBe(-30);
		expect(forecast.shortageQuantity).toBe(30);
		expect(forecast.stockStatus).toBe('stockout');
		expect(forecast.weightedAverageUnitCost).toBeCloseTo(120_000, 4);
		expect(forecast.predictedNextImportCost).toBeCloseTo(160_000, 3);
	});

	it('scopes product-linked cost vouchers strictly to the target product', () => {
		const blank = createBlankScenario();
		const p1 = createProductItem(0, { name: 'SP1', price: 200_000, unitCost: 100_000, expectedQuantity: 100 });
		const p2 = createProductItem(1, { name: 'SP2', price: 300_000, unitCost: 150_000, expectedQuantity: 50 });
		blank.products = [p1, p2];
		blank.costItems = [
			createCostLedgerItem(0, {
				name: 'Bao bì riêng SP1',
				group: 'B',
				basis: 'per_unit',
				amount: 10_000,
				productId: p1.id
			})
		];

		const res = analyzeFinancialBalance(blank);
		const eval1 = res.productResults.find((p) => p.id === p1.id)!;
		const eval2 = res.productResults.find((p) => p.id === p2.id)!;

		expect(eval1.directExpenses).toBe(1_000_000);
		expect(eval2.directExpenses).toBe(0);
		expect(res.costs.groupB).toBe(1_000_000);
	});
});
