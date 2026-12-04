import { fitRegression, type RegressionResult } from '#lib/math';
import type { ProductItem } from './types';

export interface DemandModelEvaluation {
	quantityAtPrice: (price: number) => number;
	fit: RegressionResult | null;
	error: string | null;
}

/**
 * Xây dựng hàm cầu x_i = D_i(p_i) cho một sản phẩm bằng phương pháp Bình phương tối thiểu.
 * Nếu ở chế độ 'fixed', trả về hàm hằng bằng expectedQuantity.
 */
export function buildDemandModel(product: ProductItem): DemandModelEvaluation {
	if (!product.active) {
		return {
			quantityAtPrice: () => 0,
			fit: null,
			error: null
		};
	}

	if (product.demandMode === 'fixed') {
		const fixedQ = Math.max(0, product.expectedQuantity);
		return {
			quantityAtPrice: () => fixedQ,
			fit: null,
			error: null
		};
	}

	const validSamples = product.demandSamples.filter(
		(pt) => Number.isFinite(pt.x) && Number.isFinite(pt.y) && pt.x > 0 && pt.y > 0
	);

	if (validSamples.length < 2) {
		return {
			quantityAtPrice: () => Math.max(0, product.expectedQuantity),
			fit: null,
			error: 'Cần ít nhất 2 cặp điểm hợp lệ (giá > 0, sản lượng > 0) để khớp hàm cầu D(p).'
		};
	}

	try {
		const fit = fitRegression(validSamples, product.demandModelType);
		const formattedEquation = fit.equationLabel
			.replace(/^y/, 'D(p)')
			.replaceAll('·x', '·p')
			.replaceAll('x^', 'p^');

		const labeledFit: RegressionResult = {
			...fit,
			equationLabel: formattedEquation
		};

		return {
			quantityAtPrice: (price: number) => {
				if (price <= 0) return 0;
				return Math.max(0, labeledFit.evaluate(price));
			},
			fit: labeledFit,
			error: null
		};
	} catch (err) {
		return {
			quantityAtPrice: () => Math.max(0, product.expectedQuantity),
			fit: null,
			error: err instanceof Error ? err.message : 'Không thể khớp hàm cầu từ dữ liệu đã nhập.'
		};
	}
}
