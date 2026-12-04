import { buildInterpolation, fitLinearLeastSquares } from '#lib/math';
import type {
	CostBasisType,
	CostBreakdown,
	CostGroupCode,
	EvaluatedCostItem,
	FinancialScenarioInput,
	ProductInventoryForecast,
	ProductItem,
	StockStatus
} from './types';

export const COST_GROUP_LABELS: Record<CostGroupCode, string> = {
	A: 'A. Nhập hàng & giá vốn',
	B: 'B. Logistics & lưu trữ',
	C: 'C. Vận hành điểm bán',
	D: 'D. Quản lý, tài chính & rủi ro'
};

export const COST_BASIS_LABELS: Record<CostBasisType, string> = {
	fixed: 'Cố định / tháng',
	per_unit: 'Theo sản lượng',
	percent_revenue: '% Doanh thu',
	per_order: 'Theo lượt nhập',
	per_inventory: 'Theo tồn kho BQ',
	percent_cogs: '% Giá vốn'
};

/**
 * Dự báo tồn kho, giá vốn bình quân gia quyền & xu hướng giá nhập cho từng sản phẩm
 * dựa trên tồn kho đầu kỳ và danh sách các lượt nhập hàng thực tế.
 */
export function forecastProductInventory(
	product: ProductItem,
	expectedSalesQty: number
): ProductInventoryForecast {
	const openingStock = Math.max(0, product.stockQuantity || 0);
	const openingUnitCost = Math.max(0, product.unitCost || 0);
	const sales = Math.max(0, expectedSalesQty);

	const batches = product.importBatches ?? [];
	let totalImportedQuantity = 0;
	let totalBatchGoodsCost = 0;
	let totalBatchShippingFee = 0;

	for (const b of batches) {
		const q = Math.max(0, b.quantity || 0);
		const c = Math.max(0, b.unitCost || 0);
		const ship = Math.max(0, b.shippingFee || 0);
		totalImportedQuantity += q;
		totalBatchGoodsCost += q * c;
		totalBatchShippingFee += ship;
	}

	const totalImportSpend = totalBatchGoodsCost + totalBatchShippingFee;
	const availableStock = openingStock + totalImportedQuantity;
	const projectedEndingStock = availableStock - sales;
	const shortageQuantity = projectedEndingStock < 0 ? Math.abs(projectedEndingStock) : 0;

	// Tồn kho bình quân thực tế trong kỳ
	const averageInventory =
		availableStock > 0
			? (openingStock + Math.max(0, projectedEndingStock)) / 2
			: sales * 0.25;

	// Số ngày đủ hàng (Days of Cover) dựa trên tốc độ bán 30 ngày/tháng
	const dailySales = sales / 30;
	const daysOfCover = dailySales > 1e-9 ? availableStock / dailySales : null;

	// Giá vốn bình quân gia quyền từ tồn đầu kỳ + các lượt nhập hàng
	const totalUnitsForCost = openingStock + totalImportedQuantity;
	const weightedAverageUnitCost =
		totalUnitsForCost > 1e-9
			? (openingStock * openingUnitCost + totalBatchGoodsCost) / totalUnitsForCost
			: openingUnitCost;

	// Dự báo đơn giá nhập lượt tiếp theo bằng Bình phương tối thiểu (khi có >= 2 lượt nhập)
	let predictedNextImportCost: number | null = null;
	let importCostSlope: number | null = null;
	const validBatchCosts = batches
		.map((b, idx) => ({ x: idx + 1, y: Math.max(0, b.unitCost || 0) }))
		.filter((pt) => pt.y > 0);

	if (validBatchCosts.length >= 2) {
		try {
			const trend = fitLinearLeastSquares(validBatchCosts);
			importCostSlope = trend.coefficients[1];
			predictedNextImportCost = Math.max(0, trend.evaluate(validBatchCosts.length + 1));
		} catch {
			predictedNextImportCost = null;
			importCostSlope = null;
		}
	}

	let stockStatus: StockStatus = 'healthy';
	if (projectedEndingStock < 0) {
		stockStatus = 'stockout';
	} else if (daysOfCover !== null && daysOfCover < 37) {
		// Còn dưới ~7 ngày tồn dự phòng sau khi bán hết sản lượng tháng
		stockStatus = 'low';
	} else if (daysOfCover !== null && daysOfCover > 90) {
		stockStatus = 'overstock';
	}

	return {
		openingStock,
		totalImportedQuantity,
		importBatchCount: batches.length,
		totalImportSpend,
		totalBatchShippingFee,
		availableStock,
		projectedEndingStock,
		shortageQuantity,
		averageInventory,
		daysOfCover,
		weightedAverageUnitCost,
		predictedNextImportCost,
		importCostSlope,
		stockStatus
	};
}

/**
 * Tính đơn giá vốn hiệu dụng của 1 sản phẩm:
 * - Nếu bật bảng giá chiết khấu nhập sỉ: dùng Nội suy theo khối lượng.
 * - Nếu có các lượt nhập hàng thực tế: dùng Giá vốn bình quân gia quyền (tồn đầu + phiếu nhập).
 * - Ngược lại: dùng đơn giá nhập chuẩn unitCost.
 */
export function evaluateProductUnitCost(
	product: ProductItem,
	referenceVolume: number
): number {
	if (product.useTieredWholesale && product.wholesaleTiers.length >= 2) {
		const interpolator = buildInterpolation(product.wholesaleTiers, product.interpolationMethod);
		const interpolated = interpolator.evaluate(Math.max(0, referenceVolume));
		return Math.max(0, Number.isFinite(interpolated) ? interpolated : product.unitCost);
	}

	if ((product.importBatches?.length ?? 0) > 0) {
		const inv = forecastProductInventory(product, referenceVolume);
		return inv.weightedAverageUnitCost;
	}

	return Math.max(0, product.unitCost);
}

export interface VolumeSnapshot {
	productVolumes: { product: ProductItem; quantity: number; price: number }[];
}

/**
 * Tính tổng chi phí toàn cửa hàng C(x_1..x_n, I_0, Q_{ij}, T, Q, S) từ:
 * 1. Giá vốn hàng bán & phí vận chuyển lô nhập của từng sản phẩm (Nhóm A)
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
	let batchShippingFees = 0;
	let realBatchCount = 0;
	let realInventoryTotal = 0;
	let hasRealInventoryData = false;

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

		const inv = forecastProductInventory(item.product, qty);
		if (inv.openingStock > 0 || inv.importBatchCount > 0) {
			hasRealInventoryData = true;
		}
		realBatchCount += inv.importBatchCount;
		batchShippingFees += inv.totalBatchShippingFee;
		realInventoryTotal += inv.averageInventory;
	}

	const effectiveBatchQ = adjustments.enabled ? batchQ : Math.max(1, totalQuantity);

	// Ưu tiên số lượt nhập thực tế nếu người dùng đã nhập phiếu nhập cho sản phẩm
	const ordersPerMonth =
		realBatchCount > 0
			? realBatchCount
			: adjustments.enabled
				? Math.max(30 / cycleDays, totalQuantity > 0 ? totalQuantity / effectiveBatchQ : 0)
				: totalQuantity > 0
					? 1
					: 0;

	// Ưu tiên tồn kho bình quân thực tế từ tồn đầu + lượt nhập từng SP
	const averageInventory = hasRealInventoryData
		? realInventoryTotal
		: adjustments.enabled
			? effectiveBatchQ / 2 + (totalQuantity * cycleDays) / 60
			: totalQuantity * 0.25;

	const perProductMetrics = new Map<
		string,
		{
			quantity: number;
			revenue: number;
			cogs: number;
			orders: number;
			avgInventory: number;
			active: boolean;
		}
	>();

	for (const item of snapshot.productVolumes) {
		if (!item.product.active) {
			perProductMetrics.set(item.product.id, {
				quantity: 0,
				revenue: 0,
				cogs: 0,
				orders: 0,
				avgInventory: 0,
				active: false
			});
			continue;
		}
		const qty = Math.max(0, item.quantity);
		const price = Math.max(0, item.price);
		const share = totalQuantity > 1e-9 ? qty / totalQuantity : 0;
		const productPricingVol = adjustments.enabled
			? Math.max(effectiveBatchQ * share, qty)
			: qty;
		const unitCost = evaluateProductUnitCost(item.product, productPricingVol);
		const prodCogs = qty * unitCost;
		const inv = forecastProductInventory(item.product, qty);
		productsCogs += prodCogs;

		perProductMetrics.set(item.product.id, {
			quantity: qty,
			revenue: qty * price,
			cogs: prodCogs,
			orders: inv.importBatchCount > 0 ? inv.importBatchCount : ordersPerMonth * share,
			avgInventory: inv.averageInventory,
			active: true
		});
	}

	const groupTotals: Record<CostGroupCode, number> = {
		A: productsCogs + batchShippingFees,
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
			const scoped = entry.productId ? perProductMetrics.get(entry.productId) : undefined;

			// Nếu phiếu chi gắn riêng cho 1 SP đang tạm ngừng thì không tính chi phí
			if (!entry.productId || scoped?.active) {
				const baseQty = scoped ? scoped.quantity : totalQuantity;
				const baseRev = scoped ? scoped.revenue : totalRevenue;
				const baseCogs = scoped ? scoped.cogs : productsCogs;
				const baseOrders = scoped ? scoped.orders : ordersPerMonth;
				const baseInv = scoped ? scoped.avgInventory : averageInventory;

				switch (entry.basis) {
					case 'fixed':
						computed = val * sMul;
						break;
					case 'per_unit':
						computed = baseQty * val;
						break;
					case 'percent_revenue':
						computed = baseRev * (val / 100);
						break;
					case 'per_order':
						computed = baseOrders * val;
						break;
					case 'per_inventory':
						computed = baseInv * val;
						break;
					case 'percent_cogs':
						computed = baseCogs * (val / 100);
						break;
				}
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
			productId: entry.productId,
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
		batchShippingFees,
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
