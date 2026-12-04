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

describe('Multi-Product, Inventory Batches & Cashbook Engine', () => {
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

	it('computes accurate portfolio break-even X* where P(X*) ≈ 0 for all prefill presets', () => {
		for (const preset of PRESET_SCENARIOS) {
			const input = clonePreset(preset.id);
			const result = analyzeFinancialBalance(input);

			expect(result.isEmptyDemo).toBe(false);
			expect(result.activeProductCount).toBeGreaterThanOrEqual(3);
			expect(result.inventorySummary.totalImportBatches).toBeGreaterThan(0);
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
			expect(Math.abs(revAtBE - costAtBE)).toBeLessThan(200);
		}
	});

	it('predicts weighted-average unit cost, ending stock, stockout shortage, and import cost trend', () => {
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

		// Available = 50 + 50 + 50 = 150, expected sales = 180 -> shortage = 30
		// Weighted average unit cost = (50*100k + 50*120k + 50*140k) / 150 = 120_000
		// Linear trend on batches [120k, 140k] -> next batch predicted = 160_000
		const forecast = forecastProductInventory(prod, 180);
		expect(forecast.availableStock).toBe(150);
		expect(forecast.projectedEndingStock).toBe(-30);
		expect(forecast.shortageQuantity).toBe(30);
		expect(forecast.stockStatus).toBe('stockout');
		expect(forecast.weightedAverageUnitCost).toBeCloseTo(120_000, 4);
		expect(forecast.predictedNextImportCost).toBeCloseTo(160_000, 3);
		expect(forecast.importCostSlope).toBeCloseTo(20_000, 3);
	});

	it('updates revenue, inventory, and cashbook totals dynamically from blank state', () => {
		const blank = createBlankScenario();
		const p1 = createProductItem(0, {
			sku: 'DEMO-1',
			name: 'Cà phê hạt rang xay',
			price: 220_000,
			unitCost: 110_000,
			stockQuantity: 40,
			expectedQuantity: 100
		});
		p1.importBatches.push(
			createImportBatch(0, { quantity: 80, unitCost: 115_000, shippingFee: 300_000 })
		);
		blank.products.push(p1);
		blank.selectedProductId = p1.id;
		blank.costItems.push(
			createCostLedgerItem(0, {
				name: 'Thuê ki-ốt bán hàng',
				group: 'C',
				basis: 'fixed',
				amount: 6_000_000
			})
		);

		const res = analyzeFinancialBalance(blank);
		expect(res.isEmptyDemo).toBe(false);
		expect(res.revenue).toBe(22_000_000);
		expect(res.inventorySummary.totalAvailableStock).toBe(120);
		expect(res.inventorySummary.totalProjectedEndingStock).toBe(20);
		expect(res.costs.batchShippingFees).toBe(300_000);
		expect(res.quantityBreakEven.status).toBe('reachable');
	});

	it('handles reactive Proxy state safely without throwing DataCloneError', () => {
		const retail = clonePreset('preset-retail');
		const proxied = new Proxy(retail, {});
		const result = analyzeFinancialBalance(proxied);
		expect(result.revenue).toBeGreaterThan(0);
		expect(result.quantityBreakEven.breakEvenQuantity).not.toBeNull();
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

		// 100 sp * 10.000 đ = 1.000.000 đ chỉ tính cho SP1, không cộng vào SP2
		expect(eval1.directExpenses).toBe(1_000_000);
		expect(eval2.directExpenses).toBe(0);
		expect(res.costs.groupB).toBe(1_000_000);
	});
});
