import type {
	ErrorPropagationResult,
	LeaveOneOutResult,
	Point2D,
	RootFindingResult,
	SplineSegment
} from '#lib/math';

export interface ProductImportBatch {
	id: string;
	code: string;
	date: string;
	quantity: number;
	unitCost: number;
	shippingFee: number;
	note?: string;
}

export interface AdjustmentFactorsInput {
	enabled: boolean;
	/** Chu kỳ nhập hàng mặc định của sản phẩm T_i (ngày/lần) */
	importCycleDays: number;
	/** Số lượng mỗi lần nhập mặc định Q_i (sp/lần) */
	batchQuantity: number;
	/** Hệ số quy mô hoạt động S_i (mặc định 1.0) */
	operationScale: number;
}

export interface ProductItem {
	id: string;
	sku: string;
	name: string;
	category: string;
	active: boolean;
	price: number;
	unitCost: number;
	stockQuantity: number;
	importBatches: ProductImportBatch[];
	expectedQuantity: number;
	/** Yếu tố điều chỉnh T_i, Q_i, S_i cấu hình riêng cho từng sản phẩm */
	adjustments: AdjustmentFactorsInput;
	/**
	 * Mốc giá vốn theo quy mô lô nhập (Q, c). Luôn nội suy bằng Natural Cubic Spline
	 * để ra hàm giá vốn c(Q) khi có ≥ 2 mốc.
	 */
	wholesaleTiers: Point2D[];
	/**
	 * Mốc bán hàng (giá bán p, sản lượng x). Luôn nội suy bằng Natural Cubic Spline
	 * để ra hàm sản lượng x = D(p) và doanh thu R(p) = p·D(p) khi có ≥ 2 mốc.
	 */
	demandSamples: Point2D[];
}

/** Tóm tắt 1 hàm nội suy spline của sản phẩm (để hiển thị & kiểm chứng) */
export interface SplineFunctionSummary {
	/** Tên hàm, vd: "D(p)" hoặc "c(Q)" */
	label: string;
	knotCount: number;
	/** Miền nội suy hợp lệ [x_0, x_n] — ngoài miền này giá trị bị kẹp tại mốc biên */
	domain: [number, number];
	segments: SplineSegment[];
	/** 'cubic-spline' khi ≥ 3 mốc, 'piecewise-linear' khi đúng 2 mốc */
	method: 'cubic-spline' | 'piecewise-linear';
	leaveOneOut: LeaveOneOutResult | null;
}

export type CostGroupCode = 'A' | 'B' | 'C' | 'D';

export type CostBasisType =
	| 'fixed'
	| 'per_unit'
	| 'percent_revenue'
	| 'per_order'
	| 'per_inventory'
	| 'percent_cogs';

export interface CostLedgerItem {
	id: string;
	code: string;
	name: string;
	group: CostGroupCode;
	basis: CostBasisType;
	amount: number;
	scaleWithOperation: boolean;
	active: boolean;
	/** Nếu có giá trị: chi phí gắn riêng cho sản phẩm này; nếu rỗng: chi phí chung toàn cửa hàng */
	productId?: string;
	note?: string;
}

export interface FinancialScenarioInput {
	id: string;
	name: string;
	businessType: 'blank' | 'retail' | 'minimart' | 'ecommerce' | 'custom';
	description: string;
	products: ProductItem[];
	selectedProductId: string;
	costItems: CostLedgerItem[];
	solverTolerance: number;
}

export type StockStatus = 'healthy' | 'low' | 'stockout' | 'overstock';

export interface ProductInventoryForecast {
	openingStock: number;
	totalImportedQuantity: number;
	importBatchCount: number;
	totalImportSpend: number;
	totalBatchShippingFee: number;
	availableStock: number;
	projectedEndingStock: number;
	shortageQuantity: number;
	averageInventory: number;
	daysOfCover: number | null;
	weightedAverageUnitCost: number;
	predictedNextImportCost: number | null;
	importCostSlope: number | null;
	stockStatus: StockStatus;
}

/**
 * Biên độ sai số đầu vào TỰ ĐỘNG TÍNH TOÁN cho từng sản phẩm từ độ biến thiên dữ liệu thực
 * (chuỗi lượt nhập hàng, độ lệch chuẩn đơn giá, sai số khớp hàm cầu RMSE).
 */
export interface ProductUncertaintyEstimate {
	pricePercent: number;
	priceSource: string;
	quantityPercent: number;
	quantitySource: string;
	unitCostPercent: number;
	unitCostSource: string;
	/** Sai số truyền lan cho lợi nhuận đóng góp của riêng sản phẩm này */
	contributionError: ErrorPropagationResult;
}

export interface PortfolioAutoUncertainty {
	weightedPricePercent: number;
	weightedQuantityPercent: number;
	weightedUnitCostPercent: number;
	operatingCostPercent: number;
	operatingCostSource: string;
}

export interface ProductEvaluation {
	id: string;
	sku: string;
	name: string;
	category: string;
	active: boolean;
	price: number;
	effectiveQuantity: number;
	effectiveUnitCost: number;
	revenue: number;
	cogs: number;
	directExpenses: number;
	grossProfit: number;
	netContribution: number;
	grossMarginPercent: number;
	revenueSharePercent: number;
	breakEvenQuantity: number | null;
	inventory: ProductInventoryForecast;
	uncertainty: ProductUncertaintyEstimate;
	demandSpline: SplineFunctionSummary | null;
	costSpline: SplineFunctionSummary | null;
	demandNote: string | null;
}

export interface EvaluatedCostItem {
	id: string;
	code: string;
	name: string;
	group: CostGroupCode;
	basis: CostBasisType;
	amount: number;
	active: boolean;
	scaleWithOperation: boolean;
	productId?: string;
	computedCost: number;
	sharePercent: number;
	note?: string;
}

export interface CostBreakdown {
	productsCogs: number;
	batchShippingFees: number;
	ledgerGroupA: number;
	groupA: number;
	groupB: number;
	groupC: number;
	groupD: number;
	total: number;
	averageUnitPurchaseCost: number;
	ordersPerMonth: number;
	averageInventory: number;
	scaleMultiplier: number;
	evaluatedItems: EvaluatedCostItem[];
	shares: {
		groupA: number;
		groupB: number;
		groupC: number;
		groupD: number;
	};
}

export interface PortfolioInventorySummary {
	totalOpeningStock: number;
	totalImportedQuantity: number;
	totalImportBatches: number;
	totalImportSpend: number;
	totalAvailableStock: number;
	totalProjectedEndingStock: number;
	totalShortageQuantity: number;
	totalAverageInventory: number;
	endingInventoryValue: number;
	stockoutProductCount: number;
	lowStockProductCount: number;
	overstockProductCount: number;
}

export interface MethodComparison {
	bracket: [number, number];
	bisection: RootFindingResult;
	secant: RootFindingResult;
	newton: RootFindingResult;
}

export interface BreakEvenQuantityAnalysis {
	breakEvenQuantity: number | null;
	breakEvenRevenue: number | null;
	status: 'reachable' | 'always-profitable' | 'unreachable';
	attainmentPercent: number;
	safetyMarginPercent: number | null;
	quantityGap: number | null;
	comparison: MethodComparison | null;
	note: string;
}

export interface BreakEvenPriceAnalysis {
	enabled: boolean;
	productId: string | null;
	productName: string;
	profitableRange: [number, number] | null;
	roots: number[];
	optimalPrice: number | null;
	optimalQuantity: number | null;
	maxProfit: number | null;
	comparisons: MethodComparison[];
}

export interface SensitivityItem {
	id: string;
	label: string;
	profitAtMinus10: number;
	profitAtPlus10: number;
	swing: number;
}

export interface BreakEvenChartPoint {
	x: number;
	revenue: number;
	cost: number;
	profit: number;
}

export interface PriceChartPoint {
	price: number;
	quantity: number;
	revenue: number;
	cost: number;
	profit: number;
}

export interface FinancialAnalysisResult {
	isEmptyDemo: boolean;
	activeProductCount: number;
	totalProductCount: number;
	activeCostItemCount: number;
	effectiveQuantity: number;
	weightedAveragePrice: number;
	revenue: number;
	costs: CostBreakdown;
	inventorySummary: PortfolioInventorySummary;
	profit: number;
	profitMarginPercent: number;
	costToRevenuePercent: number;
	balanceStatus: 'profit' | 'breakeven' | 'loss';
	marginalProfit: number;
	marginalCost: number;
	productResults: ProductEvaluation[];
	selectedProductResult: ProductEvaluation | null;
	demandSpline: SplineFunctionSummary | null;
	quantityBreakEven: BreakEvenQuantityAnalysis;
	priceBreakEven: BreakEvenPriceAnalysis;
	autoUncertainty: PortfolioAutoUncertainty;
	errorPropagation: ErrorPropagationResult;
	sensitivity: SensitivityItem[];
	quantitySeries: BreakEvenChartPoint[];
	priceSeries: PriceChartPoint[];
}
