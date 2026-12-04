import { describe, expect, it } from 'vitest';
import {
	analyzeFinancialBalance,
	clonePreset,
	createCostLedgerItem,
	createProductItem,
	evaluatePortfolioCosts,
	PRESET_SCENARIOS
} from './index';

describe('Multi-Product & Cashbook Financial Balance Engine', () => {
	it('computes accurate portfolio break-even X* where P(X*) ≈ 0 for all presets', () => {
		for (const preset of PRESET_SCENARIOS) {
			const input = clonePreset(preset.id);
			const result = analyzeFinancialBalance(input);

			expect(result.activeProductCount).toBeGreaterThanOrEqual(3);
			expect(result.activeCostItemCount).toBeGreaterThanOrEqual(6);
			expect(result.revenue).toBeGreaterThan(0);
			expect(result.costs.total).toBeGreaterThan(0);
			expect(result.quantityBreakEven.status).toBe('reachable');
			expect(result.quantityBreakEven.breakEvenQuantity).not.toBeNull();

			// Kiểm chứng tổng sản lượng hòa vốn phân bổ theo từng sản phẩm x_i* khớp X*
			const xStar = result.quantityBreakEven.breakEvenQuantity!;
			const sumProductBE = result.productResults.reduce(
				(acc, p) => acc + (p.breakEvenQuantity ?? 0),
				0
			);
			expect(sumProductBE).toBeCloseTo(xStar, 4);

			// Kiểm chứng P(X*) ≈ 0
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

	it('updates revenue, profit, and break-even dynamically when adding/removing products and cost items', () => {
		const retail = clonePreset('preset-retail');
		const before = analyzeFinancialBalance(retail);

		// Thêm 1 sản phẩm mới có biên lãi tốt
		const newProd = createProductItem(retail.products.length, {
			sku: 'NEW-01',
			name: 'Áo khoác kaki',
			category: 'Áo khoác',
			price: 550_000,
			unitCost: 240_000,
			expectedQuantity: 80
		});
		retail.products.push(newProd);
		const afterProduct = analyzeFinancialBalance(retail);
		expect(afterProduct.revenue).toBeGreaterThan(before.revenue);
		expect(afterProduct.activeProductCount).toBe(before.activeProductCount + 1);

		// Thêm 1 phiếu chi cố định mới vào Sổ quỹ (Nhóm D)
		const newCost = createCostLedgerItem(retail.costItems.length, {
			name: 'Thuê đơn vị kiểm toán',
			group: 'D',
			basis: 'fixed',
			amount: 5_000_000,
			scaleWithOperation: false
		});
		retail.costItems.push(newCost);
		const afterCost = analyzeFinancialBalance(retail);
		expect(afterCost.costs.groupD).toBeCloseTo(afterProduct.costs.groupD + 5_000_000, 2);
		expect(afterCost.profit).toBeCloseTo(afterProduct.profit - 5_000_000, 2);
	});

	it('fits demand curve D(p) and finds optimal price p* for selected product', () => {
		const retail = clonePreset('preset-retail');
		const result = analyzeFinancialBalance(retail);

		expect(result.demandFit).not.toBeNull();
		expect(result.demandFit!.rSquared).toBeGreaterThan(0.95);
		expect(result.priceBreakEven.enabled).toBe(true);
		expect(result.priceBreakEven.optimalPrice).not.toBeNull();
		expect(result.priceBreakEven.maxProfit).toBeGreaterThanOrEqual(result.profit - 1);
	});

	it('produces error propagation, ranked sensitivity, and handles Proxy state safely', () => {
		const ecom = clonePreset('preset-ecommerce');
		const proxied = new Proxy(ecom, {});
		const result = analyzeFinancialBalance(proxied);

		expect(result.errorPropagation.maxAbsoluteError).toBeGreaterThan(0);
		expect(result.errorPropagation.rssAbsoluteError).toBeLessThanOrEqual(
			result.errorPropagation.maxAbsoluteError + 1e-6
		);
		expect(result.sensitivity.length).toBe(6);
		expect(result.sensitivity[0].swing).toBeGreaterThanOrEqual(result.sensitivity[1].swing);
	});
});
