import {
	compareRootMethods,
	findSignChangeBrackets,
	goldenSectionMaximize,
	numericalDerivative,
	propagateError
} from '#lib/math';
import { clonePlain } from './clone';
import {
	evaluatePortfolioCosts,
	evaluateProductUnitCost,
	forecastProductInventory,
	type VolumeSnapshot
} from './cost-model';
import { buildDemandModel, type DemandModelEvaluation } from './demand-model';
import {
	aggregatePortfolioUncertainty,
	estimateProductUncertainty
} from './uncertainty-model';
import type {
	BreakEvenChartPoint,
	BreakEvenPriceAnalysis,
	BreakEvenQuantityAnalysis,
	CostGroupCode,
	FinancialAnalysisResult,
	FinancialScenarioInput,
	MethodComparison,
	PortfolioInventorySummary,
	PriceChartPoint,
	ProductEvaluation,
	ProductItem,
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

interface MixEntry {
	product: ProductItem;
	nominalQty: number;
	share: number;
	demand: DemandModelEvaluation;
}

function buildScaledSnapshot(mix: MixEntry[], totalX: number): VolumeSnapshot {
	return {
		productVolumes: mix.map((m) => ({
			product: m.product,
			quantity: m.product.active ? totalX * m.share : 0,
			price: Math.max(0, m.product.price)
		}))
	};
}

function computeSnapshotRevenue(snapshot: VolumeSnapshot): number {
	return snapshot.productVolumes.reduce(
		(acc, item) =>
			acc + (item.product.active ? Math.max(0, item.quantity) * Math.max(0, item.price) : 0),
		0
	);
}

function solvePortfolioBreakEven(
	input: FinancialScenarioInput,
	mix: MixEntry[],
	totalNominalQty: number,
	weightedAvgPrice: number
): BreakEvenQuantityAnalysis {
	const hasActiveMix = mix.some((m) => m.product.active && m.share > 0);
	if (!hasActiveMix) {
		return {
			breakEvenQuantity: null,
			breakEvenRevenue: null,
			status: 'unreachable',
			attainmentPercent: 0,
			safetyMarginPercent: null,
			quantityGap: null,
			comparison: null,
			note: 'Chưa có sản phẩm nào đang kinh doanh (hoặc sản lượng dự kiến = 0). Hãy thêm sản phẩm hoặc nạp dữ liệu mẫu.'
		};
	}

	const profitByTotalX = (totalX: number) => {
		const snap = buildScaledSnapshot(mix, totalX);
		const rev = computeSnapshotRevenue(snap);
		const cost = evaluatePortfolioCosts(input, snap).total;
		return rev - cost;
	};

	const f0 = profitByTotalX(0);
	if (f0 >= 0) {
		return {
			breakEvenQuantity: 0,
			breakEvenRevenue: 0,
			status: 'always-profitable',
			attainmentPercent: 100,
			safetyMarginPercent: 100,
			quantityGap: totalNominalQty,
			comparison: null,
			note: 'Chi phí cố định bằng 0 và lợi nhuận không âm ngay tại X = 0.'
		};
	}

	const sumBatchQ = input.products.reduce(
		(s, p) => s + (p.active && p.adjustments?.enabled ? p.adjustments.batchQuantity : 0),
		0
	);
	const baseMax = Math.max(50, totalNominalQty * 3, sumBatchQ * 2);
	let upper = baseMax;
	let brackets = findSignChangeBrackets(profitByTotalX, 0, upper, 200);

	for (let expand = 0; expand < 6 && brackets.length === 0; expand++) {
		upper *= 3;
		brackets = findSignChangeBrackets(profitByTotalX, 0, upper, 240);
	}

	if (brackets.length === 0) {
		return {
			breakEvenQuantity: null,
			breakEvenRevenue: null,
			status: 'unreachable',
			attainmentPercent: 0,
			safetyMarginPercent: null,
			quantityGap: null,
			comparison: null,
			note: 'Không tìm thấy điểm hòa vốn dương: biên lợi nhuận bình quân đang âm hoặc quá nhỏ so với chi phí.'
		};
	}

	const firstBracket = brackets[0];
	const compared = compareRootMethods(profitByTotalX, firstBracket[0], firstBracket[1], {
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
			breakEvenRevenue: null,
			status: 'unreachable',
			attainmentPercent: 0,
			safetyMarginPercent: null,
			quantityGap: null,
			comparison,
			note: 'Thuật toán chưa hội tụ trên khoảng cách ly tìm được.'
		};
	}

	const quantityGap = totalNominalQty - root;
	const attainmentPercent = root > 1e-9 ? (totalNominalQty / root) * 100 : 100;
	const safetyMarginPercent =
		totalNominalQty > 1e-9 ? ((totalNominalQty - root) / totalNominalQty) * 100 : null;

	return {
		breakEvenQuantity: root,
		breakEvenRevenue: root * weightedAvgPrice,
		status: 'reachable',
		attainmentPercent,
		safetyMarginPercent,
		quantityGap,
		comparison,
		note:
			quantityGap >= 0
				? `Tổng sản lượng dự kiến vượt điểm hòa vốn ${Math.round(quantityGap).toLocaleString('vi-VN')} sản phẩm.`
				: `Cần bán thêm khoảng ${Math.ceil(Math.abs(quantityGap)).toLocaleString('vi-VN')} sản phẩm (theo cơ cấu hiện tại) để đạt hòa vốn.`
	};
}

function solveSelectedProductPriceAnalysis(
	input: FinancialScenarioInput,
	mix: MixEntry[],
	selectedEntry: MixEntry | null
): { analysis: BreakEvenPriceAnalysis; priceSeries: PriceChartPoint[] } {
	if (
		!selectedEntry ||
		!selectedEntry.product.active ||
		selectedEntry.product.demandMode !== 'fitted'
	) {
		return {
			analysis: {
				enabled: false,
				productId: selectedEntry?.product.id ?? null,
				productName: selectedEntry?.product.name ?? '',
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

	const target = selectedEntry.product;
	const samplePrices = target.demandSamples.map((s) => s.x).filter((v) => v > 0);
	const minSample = samplePrices.length > 0 ? Math.min(...samplePrices) : target.price * 0.5;
	const maxSample = samplePrices.length > 0 ? Math.max(...samplePrices) : target.price * 1.8;

	const minP = Math.max(1000, Math.min(minSample, target.price) * 0.65);
	const maxP = Math.max(maxSample, target.price) * 1.45;

	const evaluateAtTargetPrice = (testPrice: number) => {
		const targetQty = selectedEntry.demand.quantityAtPrice(testPrice);
		const snap: VolumeSnapshot = {
			productVolumes: mix.map((m) =>
				m.product.id === target.id
					? { product: m.product, quantity: targetQty, price: testPrice }
					: { product: m.product, quantity: m.nominalQty, price: m.product.price }
			)
		};
		const rev = computeSnapshotRevenue(snap);
		const cost = evaluatePortfolioCosts(input, snap).total;
		return { targetQty, rev, cost, profit: rev - cost };
	};

	const profitByPrice = (p: number) => evaluateAtTargetPrice(p).profit;

	const brackets = findSignChangeBrackets(profitByPrice, minP, maxP, 240);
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
	const optimalQuantity = selectedEntry.demand.quantityAtPrice(optimalPrice);
	const maxProfit = opt.fOpt;

	let profitableRange: [number, number] | null = null;
	if (roots.length >= 2) {
		profitableRange = [roots[0], roots[roots.length - 1]];
	} else if (roots.length === 1) {
		const testRight = profitByPrice(roots[0] + (maxP - minP) * 0.05);
		profitableRange = testRight > 0 ? [roots[0], maxP] : [minP, roots[0]];
	} else if (maxProfit > 0) {
		profitableRange = [minP, maxP];
	}

	const pointCount = 48;
	const priceSeries: PriceChartPoint[] = [];
	for (let i = 0; i <= pointCount; i++) {
		const price = minP + ((maxP - minP) * i) / pointCount;
		const ev = evaluateAtTargetPrice(price);
		priceSeries.push({
			price,
			quantity: ev.targetQty,
			revenue: ev.rev,
			cost: ev.cost,
			profit: ev.profit
		});
	}

	return {
		analysis: {
			enabled: true,
			productId: target.id,
			productName: target.name,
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

function computeSensitivity(
	input: FinancialScenarioInput,
	mix: MixEntry[],
	nominalProfit: number
): SensitivityItem[] {
	const evalWith = (
		modifier: (
			draft: FinancialScenarioInput,
			priceMul: number,
			qtyMul: number
		) => { draft: FinancialScenarioInput; priceMul: number; qtyMul: number }
	) => {
		const clone = clonePlain(input);
		const { draft, priceMul, qtyMul } = modifier(clone, 1, 1);
		const snap: VolumeSnapshot = {
			productVolumes: draft.products.map((prod, idx) => ({
				product: prod,
				quantity: (mix[idx]?.nominalQty ?? 0) * qtyMul,
				price: prod.price * priceMul
			}))
		};
		return computeSnapshotRevenue(snap) - evaluatePortfolioCosts(draft, snap).total;
	};

	const scaleGroup = (draft: FinancialScenarioInput, group: CostGroupCode, factor: number) => {
		for (const item of draft.costItems) {
			if (item.group === group) item.amount *= factor;
		}
	};

	const drivers: {
		id: string;
		label: string;
		apply: (
			f: number,
			draft: FinancialScenarioInput
		) => { draft: FinancialScenarioInput; priceMul: number; qtyMul: number };
	}[] = [
		{
			id: 'price',
			label: 'Mặt bằng giá bán (tất cả SP)',
			apply: (f, draft) => ({ draft, priceMul: f, qtyMul: 1 })
		},
		{
			id: 'quantity',
			label: 'Tổng sản lượng tiêu thụ (X)',
			apply: (f, draft) => ({ draft, priceMul: 1, qtyMul: f })
		},
		{
			id: 'groupA',
			label: 'Giá vốn & nhập hàng (Nhóm A)',
			apply: (f, draft) => {
				for (const p of draft.products) {
					p.unitCost *= f;
					p.wholesaleTiers = p.wholesaleTiers.map((t) => ({ x: t.x, y: t.y * f }));
					p.importBatches = p.importBatches.map((b) => ({
						...b,
						unitCost: b.unitCost * f,
						shippingFee: b.shippingFee * f
					}));
				}
				scaleGroup(draft, 'A', f);
				return { draft, priceMul: 1, qtyMul: 1 };
			}
		},
		{
			id: 'groupB',
			label: 'Logistics & lưu trữ (Nhóm B)',
			apply: (f, draft) => {
				scaleGroup(draft, 'B', f);
				return { draft, priceMul: 1, qtyMul: 1 };
			}
		},
		{
			id: 'groupC',
			label: 'Vận hành điểm bán (Nhóm C)',
			apply: (f, draft) => {
				scaleGroup(draft, 'C', f);
				return { draft, priceMul: 1, qtyMul: 1 };
			}
		},
		{
			id: 'groupD',
			label: 'Quản lý & rủi ro (Nhóm D)',
			apply: (f, draft) => {
				scaleGroup(draft, 'D', f);
				return { draft, priceMul: 1, qtyMul: 1 };
			}
		}
	];

	return drivers
		.map((d) => {
			const pMinus = evalWith((draft) => d.apply(0.9, draft));
			const pPlus = evalWith((draft) => d.apply(1.1, draft));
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

function buildQuantityChartSeries(
	input: FinancialScenarioInput,
	mix: MixEntry[],
	totalNominalQty: number,
	breakEvenQuantity: number | null
): BreakEvenChartPoint[] {
	if (mix.length === 0 || totalNominalQty <= 0) return [];
	const maxRef = Math.max(
		20,
		totalNominalQty * 1.6,
		breakEvenQuantity !== null ? breakEvenQuantity * 1.5 : 0
	);
	const steps = 40;
	const points: BreakEvenChartPoint[] = [];

	for (let i = 0; i <= steps; i++) {
		const x = (maxRef * i) / steps;
		const snap = buildScaledSnapshot(mix, x);
		const revenue = computeSnapshotRevenue(snap);
		const cost = evaluatePortfolioCosts(input, snap).total;
		points.push({ x, revenue, cost, profit: revenue - cost });
	}

	return points;
}

/**
 * Động cơ phân tích tài chính tổng hợp cho nhiều sản phẩm
 * (mỗi SP có T_i, Q_i, S_i riêng và biên độ sai số đầu vào tự động tính toán).
 */
export function analyzeFinancialBalance(input: FinancialScenarioInput): FinancialAnalysisResult {
	const isEmptyDemo = input.products.length === 0 && input.costItems.length === 0;

	const rawMix = input.products.map((product) => {
		const demand = buildDemandModel(product);
		const nominalQty = product.active
			? product.demandMode === 'fitted'
				? demand.quantityAtPrice(Math.max(0, product.price))
				: Math.max(0, product.expectedQuantity)
			: 0;
		return { product, demand, nominalQty };
	});

	const totalNominalQty = rawMix.reduce((acc, m) => acc + m.nominalQty, 0);
	const mix: MixEntry[] = rawMix.map((m) => ({
		...m,
		share: totalNominalQty > 1e-9 ? m.nominalQty / totalNominalQty : 0
	}));

	const nominalSnapshot: VolumeSnapshot = {
		productVolumes: mix.map((m) => ({
			product: m.product,
			quantity: m.nominalQty,
			price: Math.max(0, m.product.price)
		}))
	};

	const revenue = computeSnapshotRevenue(nominalSnapshot);
	const costs = evaluatePortfolioCosts(input, nominalSnapshot);
	const profit = revenue - costs.total;
	const profitMarginPercent = revenue > 1e-9 ? (profit / revenue) * 100 : 0;
	const costToRevenuePercent = revenue > 1e-9 ? (costs.total / revenue) * 100 : 0;
	const weightedAveragePrice = totalNominalQty > 1e-9 ? revenue / totalNominalQty : 0;

	const balanceThreshold = Math.max(1000, revenue * 0.001);
	const balanceStatus =
		Math.abs(profit) <= balanceThreshold ? 'breakeven' : profit > 0 ? 'profit' : 'loss';

	const costByTotalX = (x: number) =>
		evaluatePortfolioCosts(input, buildScaledSnapshot(mix, Math.max(0, x))).total;
	const marginalCost =
		totalNominalQty > 0 ? numericalDerivative(costByTotalX, Math.max(1, totalNominalQty)) : 0;
	const marginalProfit = totalNominalQty > 0 ? weightedAveragePrice - marginalCost : 0;

	const quantityBreakEven = solvePortfolioBreakEven(
		input,
		mix,
		totalNominalQty,
		weightedAveragePrice
	);

	const selectedEntry =
		mix.find((m) => m.product.id === input.selectedProductId) ??
		mix.find((m) => m.product.active) ??
		mix[0] ??
		null;

	const { analysis: priceBreakEven, priceSeries } = solveSelectedProductPriceAnalysis(
		input,
		mix,
		selectedEntry
	);

	const productResults: ProductEvaluation[] = mix.map((m) => {
		const qty = m.nominalQty;
		const price = Math.max(0, m.product.price);
		const adj = m.product.adjustments;
		const pricingVol = adj?.enabled ? Math.max(adj.batchQuantity, qty) : qty;
		const effectiveUnitCost = evaluateProductUnitCost(m.product, pricingVol);
		const inventory = forecastProductInventory(m.product, m.product.active ? qty : 0);
		const prodRev = m.product.active ? qty * price : 0;
		const prodCogs = m.product.active ? qty * effectiveUnitCost : 0;
		const productScopedCosts = costs.evaluatedItems
			.filter((c) => c.productId === m.product.id)
			.reduce((sum, c) => sum + c.computedCost, 0);
		const directExpenses =
			(m.product.active ? inventory.totalBatchShippingFee : 0) + productScopedCosts;
		const grossProfit = prodRev - prodCogs;
		const netContribution = grossProfit - directExpenses;

		// Tự động ước lượng biên độ sai số riêng cho từng sản phẩm
		const uncertainty = estimateProductUncertainty(
			m.product,
			m.product.active ? qty : 0,
			effectiveUnitCost,
			directExpenses,
			m.demand.fit
		);

		return {
			id: m.product.id,
			sku: m.product.sku,
			name: m.product.name,
			category: m.product.category,
			active: m.product.active,
			price,
			effectiveQuantity: qty,
			effectiveUnitCost,
			revenue: prodRev,
			cogs: prodCogs,
			directExpenses,
			grossProfit,
			netContribution,
			grossMarginPercent: prodRev > 1e-9 ? (grossProfit / prodRev) * 100 : 0,
			revenueSharePercent: revenue > 1e-9 ? (prodRev / revenue) * 100 : 0,
			breakEvenQuantity:
				m.product.active && quantityBreakEven.breakEvenQuantity !== null
					? quantityBreakEven.breakEvenQuantity * m.share
					: null,
			inventory,
			uncertainty,
			demandFit: m.demand.fit,
			demandFitError: m.demand.error
		};
	});

	const inventorySummary: PortfolioInventorySummary = productResults.reduce<PortfolioInventorySummary>(
		(acc, p) => {
			if (!p.active) return acc;
			acc.totalOpeningStock += p.inventory.openingStock;
			acc.totalImportedQuantity += p.inventory.totalImportedQuantity;
			acc.totalImportBatches += p.inventory.importBatchCount;
			acc.totalImportSpend += p.inventory.totalImportSpend;
			acc.totalAvailableStock += p.inventory.availableStock;
			acc.totalProjectedEndingStock += Math.max(0, p.inventory.projectedEndingStock);
			acc.totalShortageQuantity += p.inventory.shortageQuantity;
			acc.totalAverageInventory += p.inventory.averageInventory;
			acc.endingInventoryValue +=
				Math.max(0, p.inventory.projectedEndingStock) * p.effectiveUnitCost;
			if (p.inventory.stockStatus === 'stockout') acc.stockoutProductCount++;
			if (p.inventory.stockStatus === 'low') acc.lowStockProductCount++;
			if (p.inventory.stockStatus === 'overstock') acc.overstockProductCount++;
			return acc;
		},
		{
			totalOpeningStock: 0,
			totalImportedQuantity: 0,
			totalImportBatches: 0,
			totalImportSpend: 0,
			totalAvailableStock: 0,
			totalProjectedEndingStock: 0,
			totalShortageQuantity: 0,
			totalAverageInventory: 0,
			endingInventoryValue: 0,
			stockoutProductCount: 0,
			lowStockProductCount: 0,
			overstockProductCount: 0
		}
	);

	const selectedProductResult =
		productResults.find((p) => p.id === selectedEntry?.product.id) ?? null;

	// Tổng hợp biên độ sai số tự động toàn cửa hàng từ các sản phẩm & sổ quỹ
	const autoUncertainty = aggregatePortfolioUncertainty(
		productResults
			.filter((p) => p.active)
			.map((p) => ({
				revenue: p.revenue,
				cogs: p.cogs,
				uncertainty: p.uncertainty
			})),
		input.costItems
	);

	// Truyền lan sai số toàn cửa hàng sử dụng biên độ tự tính của từng sản phẩm
	const errorPropagation = propagateError(
		[
			{
				name: 'priceMul',
				label: `Mặt bằng giá bán (±${autoUncertainty.weightedPricePercent.toFixed(1)}% tự tính)`,
				value: 1,
				delta: autoUncertainty.weightedPricePercent / 100
			},
			{
				name: 'qtyMul',
				label: `Tổng sản lượng tiêu thụ (±${autoUncertainty.weightedQuantityPercent.toFixed(1)}% tự tính)`,
				value: 1,
				delta: autoUncertainty.weightedQuantityPercent / 100
			},
			{
				name: 'cogsMul',
				label: `Giá vốn nhập hàng (±${autoUncertainty.weightedUnitCostPercent.toFixed(1)}% từ CV phiếu nhập)`,
				value: 1,
				delta: autoUncertainty.weightedUnitCostPercent / 100
			},
			{
				name: 'fixedMul',
				label: `Chi phí vận hành cố định (±${autoUncertainty.operatingCostPercent.toFixed(1)}% tự tính)`,
				value: 1,
				delta: autoUncertainty.operatingCostPercent / 100
			}
		],
		(vals) => {
			const draft = clonePlain(input);
			for (const p of draft.products) {
				p.unitCost *= vals.cogsMul;
				p.wholesaleTiers = p.wholesaleTiers.map((t) => ({ x: t.x, y: t.y * vals.cogsMul }));
				p.importBatches = p.importBatches.map((b) => ({
					...b,
					unitCost: b.unitCost * vals.cogsMul,
					shippingFee: b.shippingFee * vals.cogsMul
				}));
			}
			for (const c of draft.costItems) {
				if (c.basis === 'fixed') c.amount *= vals.fixedMul;
			}
			const snap: VolumeSnapshot = {
				productVolumes: draft.products.map((p, idx) => ({
					product: p,
					quantity: (mix[idx]?.nominalQty ?? 0) * vals.qtyMul,
					price: p.price * vals.priceMul
				}))
			};
			return computeSnapshotRevenue(snap) - evaluatePortfolioCosts(draft, snap).total;
		}
	);

	const sensitivity = computeSensitivity(input, mix, profit);
	const quantitySeries = buildQuantityChartSeries(
		input,
		mix,
		totalNominalQty,
		quantityBreakEven.breakEvenQuantity
	);

	return {
		isEmptyDemo,
		activeProductCount: input.products.filter((p) => p.active).length,
		totalProductCount: input.products.length,
		activeCostItemCount: input.costItems.filter((c) => c.active).length,
		effectiveQuantity: totalNominalQty,
		weightedAveragePrice,
		revenue,
		costs,
		inventorySummary,
		profit,
		profitMarginPercent,
		costToRevenuePercent,
		balanceStatus,
		marginalProfit,
		marginalCost,
		productResults,
		selectedProductResult,
		demandFit: selectedProductResult?.demandFit ?? null,
		demandFitError: selectedProductResult?.demandFitError ?? null,
		quantityBreakEven,
		priceBreakEven,
		autoUncertainty,
		errorPropagation,
		sensitivity,
		quantitySeries,
		priceSeries
	};
}
