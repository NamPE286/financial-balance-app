import { fitLinearLeastSquares } from '#lib/math';
import { buildProductSpline } from './demand-model';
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
 * dựa trên tồn kho đầu kỳ, danh sách lượt nhập hàng thực tế và yếu tố điều chỉnh T_i, Q_i của riêng SP.
 */
export function forecastProductInventory(
	product: ProductItem,
	expectedSalesQty: number
): ProductInventoryForecast {
	const openingStock = Math.max(0, product.stockQuantity || 0);
	const openingUnitCost = Math.max(0, product.unitCost || 0);
	const sales = Math.max(0, expectedSalesQty);
	const adj = product.adjustments;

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

	// Tồn kho bình quân: ưu tiên số liệu tồn đầu + nhập thực; nếu trống dùng T_i, Q_i của chính SP
	const averageInventory =
		availableStock > 0
			? (openingStock + Math.max(0, projectedEndingStock)) / 2
			: adj?.enabled
				? Math.max(1, adj.batchQuantity) / 2 + (sales * Math.max(1, adj.importCycleDays)) / 60
				: sales * 0.25;

	const dailySales = sales / 30;
	const daysOfCover = dailySales > 1e-9 ? availableStock / dailySales : null;

	const totalUnitsForCost = openingStock + totalImportedQuantity;
	const weightedAverageUnitCost =
		totalUnitsForCost > 1e-9
			? (openingStock * openingUnitCost + totalBatchGoodsCost) / totalUnitsForCost
			: openingUnitCost;

	// Dự báo đơn giá nhập lô tiếp theo bằng Bình phương tối thiểu (khi có >= 2 lượt nhập)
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
 * Hàm giá vốn c(Q) nội suy Spline từ các mốc giá vốn theo quy mô lô (luôn bật khi có ≥ 2 mốc).
 */
export function buildUnitCostSpline(product: ProductItem) {
	return buildProductSpline(product.wholesaleTiers, 'c(Q)');
}

/**
 * Giá vốn đơn vị dùng để tính COGS:
 * 1. Spline c(Q) từ mốc giá vốn theo quy mô lô (nếu có ≥ 2 mốc)
 * 2. Giá vốn bình quân gia quyền từ tồn đầu + phiếu nhập
 * 3. Giá vốn chuẩn nhập tay
 */
export function evaluateProductUnitCost(
	product: ProductItem,
	referenceVolume: number
): number {
	const costFn = buildUnitCostSpline(product);
	if (costFn) {
		const interpolated = costFn.evaluate(Math.max(0, referenceVolume));
		return interpolated > 0 ? interpolated : Math.max(0, product.unitCost);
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
 * Tính tổng chi phí toàn cửa hàng C(x_1..x_n, I_0, Q_{ij}, T_i, Q_i, S_i)
 * với yếu tố điều chỉnh T_i, Q_i, S_i được cấu hình riêng cho từng sản phẩm.
 */
export function evaluatePortfolioCosts(
	input: FinancialScenarioInput,
	snapshot: VolumeSnapshot
): CostBreakdown {
	const { costItems } = input;

	let totalQuantity = 0;
	let totalRevenue = 0;
	let productsCogs = 0;
	let batchShippingFees = 0;
	let ordersPerMonth = 0;
	let averageInventory = 0;
	let weightedScaleSum = 0;
	let scaleWeightTotal = 0;

	const perProductMetrics = new Map<
		string,
		{
			quantity: number;
			revenue: number;
			cogs: number;
			orders: number;
			avgInventory: number;
			scaleMultiplier: number;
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
				scaleMultiplier: 1,
				active: false
			});
			continue;
		}

		const qty = Math.max(0, item.quantity);
		const price = Math.max(0, item.price);
		const rev = qty * price;
		const adj = item.product.adjustments;
		const prodScale = adj?.enabled ? Math.max(0.25, adj.operationScale) : 1;
		const prodScaleMul = adj?.enabled ? Math.pow(prodScale, 0.85) : 1;
		const prodCycle = adj?.enabled ? Math.max(1, adj.importCycleDays) : 30;
		const prodBatchQ = adj?.enabled ? Math.max(1, adj.batchQuantity) : Math.max(1, qty);

		const inv = forecastProductInventory(item.product, qty);
		const prodOrders =
			inv.importBatchCount > 0
				? inv.importBatchCount
				: adj?.enabled
					? Math.max(30 / prodCycle, qty > 0 ? qty / prodBatchQ : 0)
					: qty > 0
						? 1
						: 0;

		const pricingVol = adj?.enabled ? Math.max(prodBatchQ, qty) : qty;
		const unitCost = evaluateProductUnitCost(item.product, pricingVol);
		const prodCogs = qty * unitCost;

		totalQuantity += qty;
		totalRevenue += rev;
		productsCogs += prodCogs;
		batchShippingFees += inv.totalBatchShippingFee;
		ordersPerMonth += prodOrders;
		averageInventory += inv.averageInventory;

		const weight = Math.max(1, rev);
		weightedScaleSum += prodScaleMul * weight;
		scaleWeightTotal += weight;

		perProductMetrics.set(item.product.id, {
			quantity: qty,
			revenue: rev,
			cogs: prodCogs,
			orders: prodOrders,
			avgInventory: inv.averageInventory,
			scaleMultiplier: prodScaleMul,
			active: true
		});
	}

	const portfolioScaleMultiplier =
		scaleWeightTotal > 1e-9 ? weightedScaleSum / scaleWeightTotal : 1;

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
			const scoped = entry.productId ? perProductMetrics.get(entry.productId) : undefined;
			const sMul = entry.scaleWithOperation
				? (scoped?.scaleMultiplier ?? portfolioScaleMultiplier)
				: 1;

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
		scaleMultiplier: portfolioScaleMultiplier,
		evaluatedItems,
		shares: {
			groupA: (groupTotals.A / safeTotal) * 100,
			groupB: (groupTotals.B / safeTotal) * 100,
			groupC: (groupTotals.C / safeTotal) * 100,
			groupD: (groupTotals.D / safeTotal) * 100
		}
	};
}
