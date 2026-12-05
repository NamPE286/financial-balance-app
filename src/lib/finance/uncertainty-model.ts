/**
 * Tự động ước lượng biên độ sai số đầu vào (Δp%, Δx%, Δc%, ΔFix%)
 * cho TỪNG SẢN PHẨM và toàn cửa hàng dựa trên độ phân tán thống kê thực tế:
 * - Hệ số biến thiên (Coefficient of Variation - CV = σ / μ) của các lượt nhập hàng
 * - Sai số căn quân phương chuẩn hóa (RMSE / x) của mô hình Bình phương tối thiểu D(p)
 * - Phân tán định mức chi phí trong Sổ quỹ
 */

import { propagateError, type RegressionResult } from '#lib/math';
import type {
	CostLedgerItem,
	PortfolioAutoUncertainty,
	ProductItem,
	ProductUncertaintyEstimate
} from './types';

function clamp(val: number, min: number, max: number): number {
	return Math.max(min, Math.min(max, val));
}

function coefficientOfVariationPercent(values: number[]): number | null {
	const valid = values.filter((v) => Number.isFinite(v) && v > 0);
	if (valid.length < 2) return null;
	const mean = valid.reduce((s, v) => s + v, 0) / valid.length;
	if (mean <= 1e-9) return null;
	const variance = valid.reduce((s, v) => s + (v - mean) ** 2, 0) / (valid.length - 1);
	return (Math.sqrt(variance) / mean) * 100;
}

/**
 * Tự tính biên độ sai số cho 1 sản phẩm và truyền lan sai số vào lợi nhuận đóng góp của SP đó.
 */
export function estimateProductUncertainty(
	product: ProductItem,
	effectiveQuantity: number,
	effectiveUnitCost: number,
	directExpenses: number,
	demandFit: RegressionResult | null
): ProductUncertaintyEstimate {
	const batches = product.importBatches ?? [];

	// 1. Sai số giá nhập Δc_i (%) từ độ biến động đơn giá qua các lượt nhập hàng
	const batchCostCv = coefficientOfVariationPercent(batches.map((b) => b.unitCost));
	let unitCostPercent = 3.0;
	let unitCostSource = 'Mức biến động nền (chưa đủ ≥ 2 lượt nhập)';

	if (batchCostCv !== null) {
		unitCostPercent = clamp(Math.max(1.0, batchCostCv), 1.0, 35.0);
		unitCostSource = `CV đơn giá từ ${batches.length} lượt nhập`;
	} else if (product.useTieredWholesale && product.wholesaleTiers.length >= 2) {
		const tierCv = coefficientOfVariationPercent(product.wholesaleTiers.map((t) => t.y));
		if (tierCv !== null) {
			unitCostPercent = clamp(tierCv * 0.5, 1.5, 20.0);
			unitCostSource = 'Ước lượng từ biên độ bảng chiết khấu sỉ';
		}
	}

	// 2. Sai số sản lượng Δx_i (%) từ RMSE của hàm cầu D(p) hoặc CV khối lượng nhập
	let quantityPercent = 8.0;
	let quantitySource = 'Mức biến động nhu cầu nền';

	if (product.demandMode === 'fitted' && demandFit && effectiveQuantity > 1e-9) {
		const nrmse = (demandFit.rmse / effectiveQuantity) * 100;
		// Kết hợp sai số khớp RMSE và biên bất định thị trường tối thiểu 2.5%
		quantityPercent = clamp(Math.max(2.5, nrmse * 1.5), 2.5, 35.0);
		quantitySource = `Từ sai số khớp RMSE của D(p) (${demandFit.rmse.toFixed(1)} sp)`;
	} else {
		const batchQtyCv = coefficientOfVariationPercent(batches.map((b) => b.quantity));
		if (batchQtyCv !== null) {
			quantityPercent = clamp(batchQtyCv * 0.5, 3.0, 25.0);
			quantitySource = `Từ độ phân tán SL của ${batches.length} lượt nhập`;
		}
	}

	// 3. Sai số giá bán Δp_i (%) từ độ rộng dải giá khảo sát hoặc truyền dẫn từ giá vốn
	let pricePercent = clamp(unitCostPercent * 0.5, 1.5, 10.0);
	let priceSource = 'Truyền dẫn từ độ biến động giá vốn nhập';

	if (product.demandMode === 'fitted' && product.demandSamples.length >= 2) {
		const samplePriceCv = coefficientOfVariationPercent(product.demandSamples.map((s) => s.x));
		if (samplePriceCv !== null) {
			pricePercent = clamp(samplePriceCv * 0.25, 1.5, 15.0);
			priceSource = `Từ dải giá khảo sát (${product.demandSamples.length} mốc)`;
		}
	}

	const price = Math.max(0, product.price);
	const qty = Math.max(0, effectiveQuantity);
	const unitCost = Math.max(0, effectiveUnitCost);

	const contributionError = propagateError(
		[
			{
				name: 'price',
				label: 'Giá bán (pᵢ)',
				value: price,
				delta: (price * pricePercent) / 100
			},
			{
				name: 'quantity',
				label: 'Sản lượng (xᵢ)',
				value: qty,
				delta: (qty * quantityPercent) / 100
			},
			{
				name: 'unitCost',
				label: 'Giá vốn đơn vị (cᵢ)',
				value: unitCost,
				delta: (unitCost * unitCostPercent) / 100
			}
		],
		(v) => v.price * v.quantity - v.unitCost * v.quantity - directExpenses
	);

	return {
		pricePercent,
		priceSource,
		quantityPercent,
		quantitySource,
		unitCostPercent,
		unitCostSource,
		contributionError
	};
}

/**
 * Tổng hợp biên độ sai số toàn cửa hàng từ biên độ tự tính của từng sản phẩm + độ phân tán Sổ quỹ.
 */
export function aggregatePortfolioUncertainty(
	productUncertainties: {
		revenue: number;
		cogs: number;
		uncertainty: ProductUncertaintyEstimate;
	}[],
	costItems: CostLedgerItem[]
): PortfolioAutoUncertainty {
	const totalRev = productUncertainties.reduce((s, p) => s + p.revenue, 0);
	const totalCogs = productUncertainties.reduce((s, p) => s + p.cogs, 0);

	const weightedPricePercent =
		totalRev > 1e-9
			? productUncertainties.reduce(
					(s, p) => s + (p.revenue / totalRev) * p.uncertainty.pricePercent,
					0
				)
			: 0;

	const weightedQuantityPercent =
		totalRev > 1e-9
			? productUncertainties.reduce(
					(s, p) => s + (p.revenue / totalRev) * p.uncertainty.quantityPercent,
					0
				)
			: 0;

	const weightedUnitCostPercent =
		totalCogs > 1e-9
			? productUncertainties.reduce(
					(s, p) => s + (p.cogs / totalCogs) * p.uncertainty.unitCostPercent,
					0
				)
			: 0;

	// Độ biến động chi phí vận hành: ước lượng theo mức đa dạng của các phiếu chi đang áp dụng
	const activeFixed = costItems.filter((c) => c.active && c.basis === 'fixed');
	let operatingCostPercent = 4.0;
	let operatingCostSource = 'Mức biến động chi phí vận hành nền';

	if (activeFixed.length >= 3) {
		// Số lượng giao dịch sổ quỹ càng lớn, sai số tương đối tổng giảm theo quy luật 1/sqrt(n)
		const diversified = clamp(12 / Math.sqrt(activeFixed.length), 2.0, 8.0);
		operatingCostPercent = Number(diversified.toFixed(2));
		operatingCostSource = `Tự ước lượng theo phân tán ${activeFixed.length} khoản chi cố định`;
	}

	return {
		weightedPricePercent,
		weightedQuantityPercent,
		weightedUnitCostPercent,
		operatingCostPercent,
		operatingCostSource
	};
}
