import type {
	ErrorPropagationResult,
	InterpolationMethod,
	Point2D,
	RegressionModelType,
	RegressionResult,
	RootFindingResult
} from '#lib/math';

export type DemandMode = 'fixed' | 'fitted';

/**
 * Một lượt nhập hàng (phiếu nhập lô) của từng sản phẩm.
 */
export interface ProductImportBatch {
	id: string;
	code: string;
	/** Ngày nhập trong kỳ (1..30) hoặc chuỗi ngày YYYY-MM-DD */
	date: string;
	/** Số lượng hàng nhập trong lượt này (sp) */
	quantity: number;
	/** Đơn giá nhập của lượt này (VND/sp) */
	unitCost: number;
	/** Phí vận chuyển / bốc xếp riêng cho lượt nhập (VND) */
	shippingFee: number;
	note?: string;
}

export interface ProductItem {
	id: string;
	sku: string;
	name: string;
	category: string;
	active: boolean;
	/** Giá bán sản phẩm p_i (VND/sp) */
	price: number;
	/** Giá vốn chuẩn / giá trị đơn vị tồn đầu kỳ c_{i,0} (VND/sp) */
	unitCost: number;
	/** Số lượng tồn kho đầu kỳ / hiện có I_{i,0} (sp) */
	stockQuantity: number;
	/** Danh sách các lượt nhập hàng trong kỳ cho sản phẩm này */
	importBatches: ProductImportBatch[];
	/** Sản lượng tiêu thụ dự kiến x_i (sp/tháng) khi demandMode = 'fixed' */
	expectedQuantity: number;
	/** Bật nội suy bảng giá chiết khấu nhập sỉ cho sản phẩm này */
	useTieredWholesale: boolean;
	interpolationMethod: InterpolationMethod;
	wholesaleTiers: Point2D[];
	demandMode: DemandMode;
	demandModelType: Exclude<RegressionModelType, 'polynomial'>;
	demandSamples: Point2D[];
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

export interface AdjustmentFactorsInput {
	enabled: boolean;
	importCycleDays: number;
	batchQuantity: number;
	operationScale: number;
}

export interface UncertaintyInput {
	pricePercent: number;
	quantityPercent: number;
	purchaseCostPercent: number;
	fixedCostPercent: number;
}

export interface FinancialScenarioInput {
	id: string;
	name: string;
	businessType: 'blank' | 'retail' | 'minimart' | 'ecommerce' | 'custom';
	description: string;
	products: ProductItem[];
	selectedProductId: string;
	costItems: CostLedgerItem[];
	adjustments: AdjustmentFactorsInput;
	uncertainty: UncertaintyInput;
	solverTolerance: number;
}

export type StockStatus = 'healthy' | 'low' | 'stockout' | 'overstock';

export interface ProductInventoryForecast {
	/** Tồn kho đầu kỳ I_{i,0} */
	openingStock: number;
	/** Tổng số lượng nhập từ các lượt nhập Σ Q_{ij} */
	totalImportedQuantity: number;
	/** Số lượt nhập hàng của sản phẩm */
	importBatchCount: number;
	/** Tổng chi phí nhập lô thực tế Σ (Q_{ij}*c_{ij} + ship_{ij}) */
	totalImportSpend: number;
	/** Tổng phí vận chuyển riêng của các lượt nhập */
	totalBatchShippingFee: number;
	/** Tổng hàng sẵn có trong kỳ = tồn đầu + tổng nhập */
	availableStock: number;
	/** Dự báo tồn kho cuối kỳ = availableStock - effectiveQuantity */
	projectedEndingStock: number;
	/** Số lượng thiếu hụt cần nhập thêm (nếu projectedEndingStock < 0) */
	shortageQuantity: number;
	/** Tồn kho bình quân dự kiến trong kỳ (dùng tính chi phí lưu kho) */
	averageInventory: number;
	/** Số ngày đủ hàng ước tính (Days of Inventory) */
	daysOfCover: number | null;
	/** Giá vốn bình quân gia quyền (từ tồn đầu + các lượt nhập) */
	weightedAverageUnitCost: number;
	/** Dự báo đơn giá nhập lô tiếp theo bằng Bình phương tối thiểu (khi có >= 2 lượt nhập) */
	predictedNextImportCost: number | null;
	/** Xu hướng đơn giá nhập (VND/lượt) */
	importCostSlope: number | null;
	stockStatus: StockStatus;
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
	/** Chi phí trực tiếp gắn riêng cho sản phẩm (phiếu chi gắn productId + phí VC lô nhập) */
	directExpenses: number;
	grossProfit: number;
	/** Lợi nhuận đóng góp sau giá vốn và chi phí riêng của sản phẩm */
	netContribution: number;
	grossMarginPercent: number;
	revenueSharePercent: number;
	breakEvenQuantity: number | null;
	inventory: ProductInventoryForecast;
	demandFit: RegressionResult | null;
	demandFitError: string | null;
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
	/** Tổng phí vận chuyển nhập lô phát sinh từ các phiếu nhập hàng của sản phẩm */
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
	/** Giá trị vốn đang nằm trong tồn kho cuối kỳ dự kiến */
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
	demandFit: RegressionResult | null;
	demandFitError: string | null;
	quantityBreakEven: BreakEvenQuantityAnalysis;
	priceBreakEven: BreakEvenPriceAnalysis;
	errorPropagation: ErrorPropagationResult;
	sensitivity: SensitivityItem[];
	quantitySeries: BreakEvenChartPoint[];
	priceSeries: PriceChartPoint[];
}
