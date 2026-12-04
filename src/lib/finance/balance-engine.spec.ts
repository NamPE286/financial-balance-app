import { describe, expect, it } from 'vitest';
import { analyzeFinancialBalance, clonePreset, evaluateCosts, PRESET_SCENARIOS } from './index';

describe('Financial Balance Engine', () => {
	it('computes accurate break-even quantity where P(x*) ≈ 0 for all presets', () => {
		for (const preset of PRESET_SCENARIOS) {
			const input = clonePreset(preset.id);
			const result = analyzeFinancialBalance(input);

			expect(result.revenue).toBeGreaterThan(0);
			expect(result.costs.total).toBeGreaterThan(0);
			expect(result.quantityBreakEven.status).toBe('reachable');
			expect(result.quantityBreakEven.breakEvenQuantity).not.toBeNull();

			const xStar = result.quantityBreakEven.breakEvenQuantity!;
			const profitAtBreakEven =
				input.product.price * xStar - evaluateCosts(input, xStar, input.product.price).total;
			expect(Math.abs(profitAtBreakEven)).toBeLessThan(100);
		}
	});

	it('fits demand curve D(p), finds profitable price range and optimal price p*', () => {
		const retail = clonePreset('preset-retail');
		const result = analyzeFinancialBalance(retail);

		expect(result.demandFit).not.toBeNull();
		expect(result.demandFit!.rSquared).toBeGreaterThan(0.95);
		expect(result.priceBreakEven.enabled).toBe(true);
		expect(result.priceBreakEven.optimalPrice).not.toBeNull();
		expect(result.priceBreakEven.maxProfit).toBeGreaterThanOrEqual(result.profit - 1);
	});

	it('respects tiered wholesale interpolation and reduces unit cost at larger volume', () => {
		const retail = clonePreset('preset-retail');
		retail.adjustments.enabled = false;
		const smallOrder = evaluateCosts(retail, 100, retail.product.price);
		const largeOrder = evaluateCosts(retail, 900, retail.product.price);

		expect(largeOrder.effectiveUnitPurchaseCost).toBeLessThan(
			smallOrder.effectiveUnitPurchaseCost
		);
	});

	it('produces error propagation and ranked sensitivity analysis', () => {
		const ecom = clonePreset('preset-ecommerce');
		const result = analyzeFinancialBalance(ecom);

		expect(result.errorPropagation.maxAbsoluteError).toBeGreaterThan(0);
		expect(result.errorPropagation.rssAbsoluteError).toBeLessThanOrEqual(
			result.errorPropagation.maxAbsoluteError + 1e-6
		);
		expect(result.sensitivity.length).toBe(6);
		expect(result.sensitivity[0].swing).toBeGreaterThanOrEqual(result.sensitivity[1].swing);
	});

	it('handles reactive Proxy inputs (Svelte 5 $state) without throwing DataCloneError', () => {
		const raw = clonePreset('preset-retail');
		const proxied = new Proxy(raw, {});
		const result = analyzeFinancialBalance(proxied);
		expect(result.revenue).toBeGreaterThan(0);
		expect(result.quantityBreakEven.breakEvenQuantity).not.toBeNull();
	});
});
