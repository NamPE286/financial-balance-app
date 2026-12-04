import { buildInterpolation } from '#lib/math';
import type { CostBreakdown, FinancialScenarioInput } from './types';

/**
 * Tính đơn giá nhập hàng hiệu dụng dựa trên sản lượng hoặc lô nhập Q.
 * Khi bật bảng giá chiết khấu (useTieredWholesale), sử dụng nội suy (Spline / Newton / Tuyến tính)
 * để suy ra đơn giá mượt giữa các bậc số lượng.
 */
export function evaluateUnitPurchaseCost(
	input: FinancialScenarioInput,
	referenceVolume: number
): number {
	const { costA } = input;
	if (!costA.useTieredWholesale || costA.wholesaleTiers.length < 2) {
		return Math.max(0, costA.unitPurchaseCost);
	}

	const interpolator = buildInterpolation(costA.wholesaleTiers, costA.interpolationMethod);
	const interpolated = interpolator.evaluate(Math.max(0, referenceVolume));
	return Math.max(0, Number.isFinite(interpolated) ? interpolated : costA.unitPurchaseCost);
}

/**
 * Mô hình tổng chi phí C(x, p, T, Q, S) phân rã theo đúng 4 nhóm A, B, C, D trong tài liệu:
 * - Nhóm A: Chi phí nhập hàng & giá vốn (phụ thuộc x, bảng chiết khấu nội suy, số lần nhập theo T/Q)
 * - Nhóm B: Chi phí logistics & lưu trữ (vận chuyển, tồn kho theo Q & T, hao hụt, kho cố định theo S)
 * - Nhóm C: Chi phí vận hành điểm bán (mặt bằng, nhân sự, tiện ích điều chỉnh theo quy mô S + phí sàn)
 * - Nhóm D: Chi phí quản lý, tài chính & rủi ro (quản lý theo S, lãi vay, dự phòng rủi ro, thuế)
 */
export function evaluateCosts(
	input: FinancialScenarioInput,
	quantity: number,
	price: number
): CostBreakdown {
	const x = Math.max(0, quantity);
	const p = Math.max(0, price);
	const revenue = p * x;

	const { costA, costB, costC, costD, adjustments } = input;

	// Tính các hệ số điều chỉnh T, Q, S
	const scale = adjustments.enabled ? Math.max(0.25, adjustments.operationScale) : 1;
	// Tính kinh tế theo quy mô (phi tuyến nhẹ: S^0.85)
	const scaleMultiplier = adjustments.enabled ? Math.pow(scale, 0.85) : 1;

	const cycleDays = adjustments.enabled ? Math.max(1, adjustments.importCycleDays) : 30;
	const batchQ = adjustments.enabled ? Math.max(1, adjustments.batchQuantity) : Math.max(1, x);

	// Số lần nhập hàng mỗi tháng: bị chi phối bởi chu kỳ nhập hàng T và nhu cầu x / Q
	const ordersPerMonth = adjustments.enabled
		? Math.max(30 / cycleDays, x > 0 ? x / batchQ : 0)
		: x > 0
			? 1
			: 0;

	// Mức tồn kho bình quân trong tháng (Q/2 cộng lượng đệm theo chu kỳ T)
	const averageInventory = adjustments.enabled
		? batchQ / 2 + (x * cycleDays) / 60
		: x * 0.25;

	// Khối lượng tham chiếu để tra giá sỉ chiết khấu: ưu tiên Q khi bật điều chỉnh, ngược lại dùng x
	const pricingVolume = adjustments.enabled ? Math.max(batchQ, x) : x;
	const effectiveUnitPurchaseCost = evaluateUnitPurchaseCost(input, pricingVolume);

	// Nhóm A: Chi phí nhập hàng và giá vốn
	const goodsCost = x * effectiveUnitPurchaseCost;
	const orderingCost = ordersPerMonth * Math.max(0, costA.orderProcessingCost);
	const groupA = goodsCost + orderingCost;

	// Nhóm B: Chi phí logistics và lưu trữ
	const shippingCost = x * Math.max(0, costB.shippingCostPerUnit);
	const storageCost = averageInventory * Math.max(0, costB.storageCostPerUnit);
	const spoilageCost = goodsCost * (Math.max(0, costB.spoilageRatePercent) / 100);
	const warehouseFixed = Math.max(0, costB.warehouseFixedCost) * scaleMultiplier;
	const groupB = shippingCost + storageCost + spoilageCost + warehouseFixed;

	// Nhóm C: Chi phí vận hành điểm bán
	const storeFixed =
		(Math.max(0, costC.rentCost) +
			Math.max(0, costC.staffCost) +
			Math.max(0, costC.utilitiesCost)) *
		scaleMultiplier;
	const platformFee = revenue * (Math.max(0, costC.platformFeePercent) / 100);
	const groupC = storeFixed + platformFee;

	// Nhóm D: Chi phí quản lý, tài chính và rủi ro
	const adminFixed =
		Math.max(0, costD.managementCost) * scaleMultiplier +
		Math.max(0, costD.financialInterestCost);
	const riskAndTax =
		revenue * ((Math.max(0, costD.riskReservePercent) + Math.max(0, costD.taxPercent)) / 100);
	const groupD = adminFixed + riskAndTax;

	const total = groupA + groupB + groupC + groupD;
	const safeTotal = total > 1e-9 ? total : 1;

	return {
		groupA,
		groupB,
		groupC,
		groupD,
		total,
		effectiveUnitPurchaseCost,
		ordersPerMonth,
		averageInventory,
		scaleMultiplier,
		shares: {
			groupA: (groupA / safeTotal) * 100,
			groupB: (groupB / safeTotal) * 100,
			groupC: (groupC / safeTotal) * 100,
			groupD: (groupD / safeTotal) * 100
		}
	};
}
