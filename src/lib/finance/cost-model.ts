import { buildInterpolation } from '#lib/math';
import type {
	CostBasisType,
	CostBreakdown,
	CostGroupCode,
	EvaluatedCostItem,
	FinancialScenarioInput,
	ProductItem
} from './types';

export const COST_GROUP_LABELS: Record<CostGroupCode, string> = {
	A: 'A. Nhập hàng & giá vốn',
	B: 'B. Logistics & lưu trữ',
	C: 'C. Vận hành điểm bán',
	D: 'D. Quản lý, tài chính & rủi ro'
};

export const COST_BASIS_LABELS: Record<CostBasisType, string> = {
	fixed: 'Cố định / tháng (VND)',
	per_unit: 'Theo sản lượng (VND/sp)',
	percent_revenue: 'Theo % doanh thu (% DT)',
	per_order: 'Theo lần nhập hàng (VND/lần)',
	per_inventory: 'Theo tồn kho BQ (VND/sp tồn)',
	percent_cogs: 'Theo % giá vốn (% COGS)'
};

/**
 * Tính đơn giá nhập hiệu dụng của 1 sản phẩm (hỗ trợ nội suy bảng giá chiết khấu nhập sỉ).
 */
export function evaluateProductUnitCost(
	product: ProductItem,
	referenceVolume: number
): number {
	if (!product.useTieredWholesale || product.wholesaleTiers.length < 2) {
		return Math.max(0, product.unitCost);
	}

	const interpolator = buildInterpolation(product.wholesaleTiers, product.interpolationMethod);
	const interpolated = interpolator.evaluate(Math.max(0, referenceVolume));
	return Math.max(0, Number.isFinite(interpolated) ? interpolated : product.unitCost);
}

export interface VolumeSnapshot {
	productVolumes: { product: ProductItem; quantity: number; price: number }[];
}

/**
 * Tính tổng chi phí toàn cửa hàng C(x_1..x_n, T, Q, S) từ:
 * 1. Giá vốn hàng nhập của toàn bộ sản phẩm đang kinh doanh (Nhóm A)
 * 2. Toàn bộ các phiếu chi trong Sổ quỹ (costItems) thuộc 4 nhóm A, B, C, D
 */
export function evaluatePortfolioCosts(
	input: FinancialScenarioInput,
	snapshot: VolumeSnapshot
): CostBreakdown {
	const { adjustments, costItems } = input;

	let totalQuantity = 0;
	let totalRevenue = 0;
	let productsCogs = 0;

	const scale = adjustments.enabled ? Math.max(0.25, adjustments.operationScale) : 1;
	const scaleMultiplier = adjustments.enabled ? Math.pow(scale, 0.85) : 1;
	const cycleDays = adjustments.enabled ? Math.max(1, adjustments.importCycleDays) : 30;
	const batchQ = adjustments.enabled ? Math.max(1, adjustments.batchQuantity) : 1;

	for (const item of snapshot.productVolumes) {
		if (!item.product.active) continue;
		const qty = Math.max(0, item.quantity);
		const price = Math.max(0, item.price);
		totalQuantity += qty;
		totalRevenue += qty * price;
	}

	const effectiveBatchQ = adjustments.enabled ? batchQ : Math.max(1, totalQuantity);
	const ordersPerMonth = adjustments.enabled
		? Math.max(30 / cycleDays, totalQuantity > 0 ? totalQuantity / effectiveBatchQ : 0)
		: totalQuantity > 0
			? 1
			: 0;

	const averageInventory = adjustments.enabled
		? effectiveBatchQ / 2 + (totalQuantity * cycleDays) / 60
		: totalQuantity * 0.25;

	// Tính giá vốn từng sản phẩm (dùng tỷ trọng lô nhập khi bật điều chỉnh)
	for (const item of snapshot.productVolumes) {
		if (!item.product.active) continue;
		const qty = Math.max(0, item.quantity);
		const share = totalQuantity > 1e-9 ? qty / totalQuantity : 0;
		const productPricingVol = adjustments.enabled
			? Math.max(effectiveBatchQ * share, qty)
			: qty;
		const unitCost = evaluateProductUnitCost(item.product, productPricingVol);
		productsCogs += qty * unitCost;
	}

	const groupTotals: Record<CostGroupCode, number> = {
		A: productsCogs,
		B: 0,
		C: 0,
		D: 0
	};
	let ledgerGroupA = 0;

	const rawEvaluated: Omit<EvaluatedCostItem, 'sharePercent'>[] = [];

	for (const entry of costItems) {
		let computed = 0;
		if (entry.active) {
			const val = Math.max(0, entry.amount);
			const sMul = entry.scaleWithOperation ? scaleMultiplier : 1;
			switch (entry.basis) {
				case 'fixed':
					computed = val * sMul;
					break;
				case 'per_unit':
					computed = totalQuantity * val;
					break;
				case 'percent_revenue':
					computed = totalRevenue * (val / 100);
					break;
				case 'per_order':
					computed = ordersPerMonth * val;
					break;
				case 'per_inventory':
					computed = averageInventory * val;
					break;
				case 'percent_cogs':
					computed = productsCogs * (val / 100);
					break;
			}
		}

		groupTotals[entry.group] += computed;
		if (entry.group === 'A') {
			ledgerGroupA += computed;
		}

		rawEvaluated.push({
			id: entry.id,
			code: entry.code,
			name: entry.name,
			group: entry.group,
			basis: entry.basis,
			amount: entry.amount,
			active: entry.active,
			scaleWithOperation: entry.scaleWithOperation,
			computedCost: computed,
			note: entry.note
		});
	}

	const total = groupTotals.A + groupTotals.B + groupTotals.C + groupTotals.D;
	const safeTotal = total > 1e-9 ? total : 1;

	const evaluatedItems: EvaluatedCostItem[] = rawEvaluated.map((it) => ({
		...it,
		sharePercent: (it.computedCost / safeTotal) * 100
	}));

	return {
		productsCogs,
		ledgerGroupA,
		groupA: groupTotals.A,
		groupB: groupTotals.B,
		groupC: groupTotals.C,
		groupD: groupTotals.D,
		total,
		averageUnitPurchaseCost: totalQuantity > 1e-9 ? productsCogs / totalQuantity : 0,
		ordersPerMonth,
		averageInventory,
		scaleMultiplier,
		evaluatedItems,
		shares: {
			groupA: (groupTotals.A / safeTotal) * 100,
			groupB: (groupTotals.B / safeTotal) * 100,
			groupC: (groupTotals.C / safeTotal) * 100,
			groupD: (groupTotals.D / safeTotal) * 100
		}
	};
}
