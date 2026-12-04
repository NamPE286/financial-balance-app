import {
	compareRootMethods,
	findSignChangeBrackets,
	goldenSectionMaximize,
	numericalDerivative,
	propagateError
} from '#lib/math';
import { clonePlain } from './clone';
import { evaluateCosts } from './cost-model';
import { buildDemandModel } from './demand-model';
import type {
	BreakEvenChartPoint,
	BreakEvenPriceAnalysis,
	BreakEvenQuantityAnalysis,
	FinancialAnalysisResult,
	FinancialScenarioInput,
	MethodComparison,
	PriceChartPoint,
	SensitivityItem
} from './types';

function pickBestRoot(comparison: MethodComparison): number | null {
	if (comparison.bisection.converged && comparison.bisection.root !== null) {
		return comparison.bisection.root;
	}
	if (comparison.newton.converged && comparison.newton.root !== null) {
		return comparison.newton.root;
	}
	if (comparison.secant.converged && comparison.secant.root !== null) {
		return comparison.secant.root;
	}
	return null;
}

/**
 * Tìm sản lượng hòa vốn x* sao cho P(x) = p*x - C(x, p, T, Q, S) = 0
 * bằng cách quét khoảng đổi dấu mở rộng động và so sánh 3 phương pháp (Chia đôi, Dây cung, Newton).
 */
function solveQuantityBreakEven(
	input: FinancialScenarioInput,
	effectiveQuantity: number,
	price: number
): BreakEvenQuantityAnalysis {
	const profitByX = (x: number) => price * x - evaluateCosts(input, x, price).total;
	const f0 = profitByX(0);

	if (f0 >= 0) {
		return {
			breakEvenQuantity: 0,
			status: 'always-profitable',
			attainmentPercent: 100,
			safetyMarginPercent: 100,
			quantityGap: effectiveQuantity,
			comparison: null,
			note: 'Chi phí cố định bằng 0 và lợi nhuận không âm ngay tại x = 0.'
		};
	}

	// Mở rộng cận trên tự động để tìm khoảng đổi dấu f(a)*f(b) <= 0
	const baseMax = Math.max(50, effectiveQuantity * 3, input.adjustments.batchQuantity * 2);
	let upper = baseMax;
	let brackets = findSignChangeBrackets(profitByX, 0, upper, 200);

	for (let expand = 0; expand < 6 && brackets.length === 0; expand++) {
		upper *= 3;
		brackets = findSignChangeBrackets(profitByX, 0, upper, 240);
	}

	if (brackets.length === 0) {
		return {
			breakEvenQuantity: null,
			status: 'unreachable',
			attainmentPercent: 0,
			safetyMarginPercent: null,
			quantityGap: null,
			comparison: null,
			note: 'Không tìm thấy điểm hòa vốn dương: biên lợi nhuận trên mỗi sản phẩm đang âm hoặc quá nhỏ so với chi phí.'
		};
	}

	const firstBracket = brackets[0];
	const compared = compareRootMethods(profitByX, firstBracket[0], firstBracket[1], {
		tolerance: input.solverTolerance,
		maxIterations: 80
	});

	const comparison: MethodComparison = {
		bracket: firstBracket,
		...compared
	};

	const root = pickBestRoot(comparison);
	if (root === null) {
		return {
			breakEvenQuantity: null,
			status: 'unreachable',
			attainmentPercent: 0,
			safetyMarginPercent: null,
			quantityGap: null,
			comparison,
			note: 'Thuật toán chưa hội tụ trên khoảng cách ly tìm được.'
		};
	}

	const quantityGap = effectiveQuantity - root;
	const attainmentPercent = root > 1e-9 ? (effectiveQuantity / root) * 100 : 100;
	const safetyMarginPercent =
		effectiveQuantity > 1e-9 ? ((effectiveQuantity - root) / effectiveQuantity) * 100 : null;

	return {
		breakEvenQuantity: root,
		status: 'reachable',
		attainmentPercent,
		safetyMarginPercent,
		quantityGap,
		comparison,
		note:
			quantityGap >= 0
				? `Sản lượng dự kiến vượt điểm cân bằng ${Math.round(quantityGap).toLocaleString('vi-VN')} sản phẩm.`
				: `Cần bán thêm khoảng ${Math.ceil(Math.abs(quantityGap)).toLocaleString('vi-VN')} sản phẩm để đạt hòa vốn.`
	};
}

/**
 * Khi bật hàm cầu x = D(p), tìm các ngưỡng giá hòa vốn [p_min, p_max] (P(p) = 0)
 * và mức giá bán tối ưu p* tối đa hóa lợi nhuận bằng Golden Section Search.
 */
function solvePriceBreakEven(
	input: FinancialScenarioInput,
	quantityAtPrice: (price: number) => number
): { analysis: BreakEvenPriceAnalysis; priceSeries: PriceChartPoint[] } {
	if (input.product.demandMode !== 'fitted') {
		return {
			analysis: {
				enabled: false,
				profitableRange: null,
				roots: [],
				optimalPrice: null,
				optimalQuantity: null,
				maxProfit: null,
				comparisons: []
			},
			priceSeries: []
		};
	}

	const samplePrices = input.product.demandSamples.map((s) => s.x).filter((v) => v > 0);
	const minSample = samplePrices.length > 0 ? Math.min(...samplePrices) : input.product.price * 0.5;
	const maxSample = samplePrices.length > 0 ? Math.max(...samplePrices) : input.product.price * 1.8;

	const minP = Math.max(1000, Math.min(minSample, input.product.price) * 0.65);
	const maxP = Math.max(maxSample, input.product.price) * 1.45;

	const profitByPrice = (price: number) => {
		const qty = quantityAtPrice(price);
		return price * qty - evaluateCosts(input, qty, price).total;
	};

	const brackets = findSignChangeBrackets(profitByPrice, minP, maxP, 260);
	const comparisons: MethodComparison[] = [];
	const roots: number[] = [];

	for (const bracket of brackets.slice(0, 3)) {
		const compared = compareRootMethods(profitByPrice, bracket[0], bracket[1], {
			tolerance: Math.max(1, input.solverTolerance * 100),
			maxIterations: 80
		});
		const comp: MethodComparison = { bracket, ...compared };
		comparisons.push(comp);
		const r = pickBestRoot(comp);
		if (r !== null) roots.push(r);
	}

	roots.sort((a, b) => a - b);

	const opt = goldenSectionMaximize(profitByPrice, minP, maxP, Math.max(1, (maxP - minP) * 1e-5));
	const optimalPrice = opt.xOpt;
	const optimalQuantity = quantityAtPrice(optimalPrice);
	const maxProfit = opt.fOpt;

	let profitableRange: [number, number] | null = null;
	if (roots.length >= 2) {
		profitableRange = [roots[0], roots[roots.length - 1]];
	} else if (roots.length === 1) {
		// Kiểm tra phía nào của nghiệm cho lợi nhuận dương
		const testRight = profitByPrice(roots[0] + (maxP - minP) * 0.05);
		profitableRange = testRight > 0 ? [roots[0], maxP] : [minP, roots[0]];
	} else if (maxProfit > 0) {
		profitableRange = [minP, maxP];
	}

	const pointCount = 48;
	const priceSeries: PriceChartPoint[] = [];
	for (let i = 0; i <= pointCount; i++) {
		const price = minP + ((maxP - minP) * i) / pointCount;
		const quantity = quantityAtPrice(price);
		const revenue = price * quantity;
		const cost = evaluateCosts(input, quantity, price).total;
		priceSeries.push({
			price,
			quantity,
			revenue,
			cost,
			profit: revenue - cost
		});
	}

	return {
		analysis: {
			enabled: true,
			profitableRange,
			roots,
			optimalPrice,
			optimalQuantity,
			maxProfit,
			comparisons
		},
		priceSeries
	};
}

/**
 * Phân tích độ nhạy (±10% trên từng yếu tố chính) để xếp hạng tác động lên lợi nhuận.
 */
function computeSensitivity(
	input: FinancialScenarioInput,
	effectiveQuantity: number,
	nominalProfit: number
): SensitivityItem[] {
	const price = input.product.price;

	const evalWith = (
		modifier: (draft: FinancialScenarioInput, qty: number, p: number) => {
			draft: FinancialScenarioInput;
			qty: number;
			p: number;
		}
	) => {
		const clone: FinancialScenarioInput = clonePlain(input);
		const { draft, qty, p } = modifier(clone, effectiveQuantity, price);
		const rev = p * qty;
		const cost = evaluateCosts(draft, qty, p).total;
		return rev - cost;
	};

	const drivers: {
		id: string;
		label: string;
		apply: (factor: number, draft: FinancialScenarioInput, qty: number, p: number) => {
			draft: FinancialScenarioInput;
			qty: number;
			p: number;
		};
	}[] = [
		{
			id: 'price',
			label: 'Giá bán sản phẩm (p)',
			apply: (f, draft, qty, p) => ({ draft, qty, p: p * f })
		},
		{
			id: 'quantity',
			label: 'Sản lượng tiêu thụ (x)',
			apply: (f, draft, qty, p) => ({ draft, qty: qty * f, p })
		},
		{
			id: 'purchaseCost',
			label: 'Giá nhập hàng (Nhóm A)',
			apply: (f, draft, qty, p) => {
				draft.costA.unitPurchaseCost *= f;
				draft.costA.wholesaleTiers = draft.costA.wholesaleTiers.map((t) => ({
					x: t.x,
					y: t.y * f
				}));
				return { draft, qty, p };
			}
		},
		{
			id: 'logistics',
			label: 'Logistics & lưu trữ (Nhóm B)',
			apply: (f, draft, qty, p) => {
				draft.costB.shippingCostPerUnit *= f;
				draft.costB.storageCostPerUnit *= f;
				draft.costB.warehouseFixedCost *= f;
				return { draft, qty, p };
			}
		},
		{
			id: 'storeOps',
			label: 'Vận hành điểm bán (Nhóm C)',
			apply: (f, draft, qty, p) => {
				draft.costC.rentCost *= f;
				draft.costC.staffCost *= f;
				draft.costC.utilitiesCost *= f;
				draft.costC.platformFeePercent *= f;
				return { draft, qty, p };
			}
		},
		{
			id: 'adminRisk',
			label: 'Quản lý & rủi ro (Nhóm D)',
			apply: (f, draft, qty, p) => {
				draft.costD.managementCost *= f;
				draft.costD.financialInterestCost *= f;
				draft.costD.riskReservePercent *= f;
				return { draft, qty, p };
			}
		}
	];

	return drivers
		.map((d) => {
			const pMinus = evalWith((draft, qty, p) => d.apply(0.9, draft, qty, p));
			const pPlus = evalWith((draft, qty, p) => d.apply(1.1, draft, qty, p));
			return {
				id: d.id,
				label: d.label,
				profitAtMinus10: pMinus - nominalProfit,
				profitAtPlus10: pPlus - nominalProfit,
				swing: Math.abs(pPlus - pMinus)
			};
		})
		.sort((a, b) => b.swing - a.swing);
}

/**
 * Sinh chuỗi điểm dữ liệu R(x), C(x), P(x) để vẽ biểu đồ Cán cân & Điểm hòa vốn.
 */
function buildQuantityChartSeries(
	input: FinancialScenarioInput,
	effectiveQuantity: number,
	breakEvenQuantity: number | null
): BreakEvenChartPoint[] {
	const price = input.product.price;
	const maxRef = Math.max(
		20,
		effectiveQuantity * 1.6,
		breakEvenQuantity !== null ? breakEvenQuantity * 1.5 : 0
	);
	const steps = 40;
	const points: BreakEvenChartPoint[] = [];

	for (let i = 0; i <= steps; i++) {
		const x = (maxRef * i) / steps;
		const revenue = price * x;
		const cost = evaluateCosts(input, x, price).total;
		points.push({ x, revenue, cost, profit: revenue - cost });
	}

	return points;
}

/**
 * Hàm điều phối chính — nhận kịch bản đầu vào và trả về toàn bộ kết quả cân bằng tài chính,
 * nghiệm điểm hòa vốn, dữ liệu so sánh thuật toán, sai số truyền lan và dữ liệu biểu đồ.
 */
export function analyzeFinancialBalance(input: FinancialScenarioInput): FinancialAnalysisResult {
	const price = Math.max(0, input.product.price);
	const demand = buildDemandModel(input.product);
	const effectiveQuantity =
		input.product.demandMode === 'fitted'
			? demand.quantityAtPrice(price)
			: Math.max(0, input.product.expectedQuantity);

	const revenue = price * effectiveQuantity;
	const costs = evaluateCosts(input, effectiveQuantity, price);
	const profit = revenue - costs.total;
	const profitMarginPercent = revenue > 1e-9 ? (profit / revenue) * 100 : 0;

	const balanceThreshold = Math.max(1000, revenue * 0.001);
	const balanceStatus =
		Math.abs(profit) <= balanceThreshold ? 'breakeven' : profit > 0 ? 'profit' : 'loss';

	// Đạo hàm số: chi phí biên và lợi nhuận biên tại sản lượng hiện tại
	const costByX = (x: number) => evaluateCosts(input, Math.max(0, x), price).total;
	const marginalCost = numericalDerivative(costByX, Math.max(1, effectiveQuantity));
	const marginalProfit = price - marginalCost;

	const quantityBreakEven = solveQuantityBreakEven(input, effectiveQuantity, price);
	const { analysis: priceBreakEven, priceSeries } = solvePriceBreakEven(
		input,
		demand.quantityAtPrice
	);

	// Sai số truyền lan cho lợi nhuận P từ độ bất định đầu vào
	const baseFixedScale = 1;
	const errorPropagation = propagateError(
		[
			{
				name: 'price',
				label: 'Giá bán (p)',
				value: price,
				delta: (price * Math.max(0, input.uncertainty.pricePercent)) / 100
			},
			{
				name: 'quantity',
				label: 'Sản lượng (x)',
				value: effectiveQuantity,
				delta: (effectiveQuantity * Math.max(0, input.uncertainty.quantityPercent)) / 100
			},
			{
				name: 'purchaseMultiplier',
				label: 'Giá nhập hàng (A)',
				value: 1,
				delta: Math.max(0, input.uncertainty.purchaseCostPercent) / 100
			},
			{
				name: 'fixedCostMultiplier',
				label: 'Chi phí vận hành cố định (B, C, D)',
				value: baseFixedScale,
				delta: Math.max(0, input.uncertainty.fixedCostPercent) / 100
			}
		],
		(vals) => {
			const draft: FinancialScenarioInput = clonePlain(input);
			draft.costA.unitPurchaseCost *= vals.purchaseMultiplier;
			draft.costA.wholesaleTiers = draft.costA.wholesaleTiers.map((t) => ({
				x: t.x,
				y: t.y * vals.purchaseMultiplier
			}));
			draft.costB.warehouseFixedCost *= vals.fixedCostMultiplier;
			draft.costC.rentCost *= vals.fixedCostMultiplier;
			draft.costC.staffCost *= vals.fixedCostMultiplier;
			draft.costC.utilitiesCost *= vals.fixedCostMultiplier;
			draft.costD.managementCost *= vals.fixedCostMultiplier;
			draft.costD.financialInterestCost *= vals.fixedCostMultiplier;

			const rev = vals.price * vals.quantity;
			const c = evaluateCosts(draft, vals.quantity, vals.price).total;
			return rev - c;
		}
	);

	const sensitivity = computeSensitivity(input, effectiveQuantity, profit);
	const quantitySeries = buildQuantityChartSeries(
		input,
		effectiveQuantity,
		quantityBreakEven.breakEvenQuantity
	);

	return {
		effectiveQuantity,
		revenue,
		costs,
		profit,
		profitMarginPercent,
		balanceStatus,
		marginalProfit,
		marginalCost,
		demandFit: demand.fit,
		demandFitError: demand.error,
		quantityBreakEven,
		priceBreakEven,
		errorPropagation,
		sensitivity,
		quantitySeries,
		priceSeries
	};
}
