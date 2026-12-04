import type {
	ErrorPropagationResult,
	InterpolationMethod,
	Point2D,
	RegressionModelType,
	RegressionResult,
	RootFindingResult
} from '#lib/math';

export type DemandMode = 'fixed' | 'fitted';

export interface ProductItem {
	id: string;
	sku: string;
	name: string;
	category: string;
	active: boolean;
	/** Giá bán sản phẩm p_i (VND/sp) */
	price: number;
	/** Giá vốn nhập chuẩn c_i (VND/sp) */
	unitCost: number;
	/** Sản lượng tiêu thụ dự kiến x_i (sp/tháng) khi demandMode = 'fixed' */
	expectedQuantity: number;
	/** Bật nội suy bảng giá chiết khấu nhập sỉ cho sản phẩm này */
	useTieredWholesale: boolean;
	interpolationMethod: InterpolationMethod;
	/** Bảng giá nhập: x = số lượng, y = đơn giá nhập (VND/sp) */
	wholesaleTiers: Point2D[];
	/** Chế độ tính sản lượng: cố định hoặc ước lượng theo hàm cầu x_i = D_i(p_i) */
	demandMode: DemandMode;
	demandModelType: Exclude<RegressionModelType, 'polynomial'>;
	/** Tập điểm khảo sát (x = giá bán p_i, y = sản lượng x_i) */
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
	/** Số tiền (VND) hoặc tỷ lệ (%) tùy theo basis */
	amount: number;
	/** Có điều chỉnh theo hệ số quy mô S^0.85 hay không */
	scaleWithOperation: boolean;
	active: boolean;
	note?: string;
}

export interface AdjustmentFactorsInput {
	enabled: boolean;
	/** Chu kỳ nhập hàng T (ngày/lần nhập) */
	importCycleDays: number;
	/** Số lượng hàng mỗi lần nhập Q (tổng sp/lần nhập) */
	batchQuantity: number;
	/** Quy mô hoạt động S (hệ số, mặc định 1.0) */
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
	businessType: 'retail' | 'minimart' | 'ecommerce' | 'custom';
	description: string;
	/** Danh sách nhiều sản phẩm (từng loại sản phẩm p_i, x_i, c_i) */
	products: ProductItem[];
	/** ID sản phẩm đang được chọn để phân tích đường cầu & tối ưu giá chi tiết */
	selectedProductId: string;
	/** Danh sách nhiều khoản chi phí theo sổ quỹ (4 nhóm A, B, C, D) */
	costItems: CostLedgerItem[];
	adjustments: AdjustmentFactorsInput;
	uncertainty: UncertaintyInput;
	solverTolerance: number;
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
	grossProfit: number;
	grossMarginPercent: number;
	revenueSharePercent: number;
	/** Sản lượng hòa vốn phân bổ theo cơ cấu bán hàng x_i* */
	breakEvenQuantity: number | null;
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
	computedCost: number;
	sharePercent: number;
	note?: string;
}

export interface CostBreakdown {
	/** Tổng giá vốn hàng nhập tự động từ danh sách sản phẩm (thuộc Nhóm A) */
	productsCogs: number;
	/** Chi phí bổ sung trong Sổ quỹ theo từng nhóm */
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

export interface MethodComparison {
	bracket: [number, number];
	bisection: RootFindingResult;
	secant: RootFindingResult;
	newton: RootFindingResult;
}

export interface BreakEvenQuantityAnalysis {
	/** Tổng sản lượng hòa vốn toàn cửa hàng X* (giữ nguyên cơ cấu tỷ trọng sản phẩm) */
	breakEvenQuantity: number | null;
	/** Doanh thu hòa vốn tương ứng R(X*) */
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
	activeProductCount: number;
	totalProductCount: number;
	activeCostItemCount: number;
	/** Tổng sản lượng tiêu thụ toàn cửa hàng X = sum(x_i) */
	effectiveQuantity: number;
	/** Đơn giá bán bình quân gia quyền */
	weightedAveragePrice: number;
	revenue: number;
	costs: CostBreakdown;
	profit: number;
	profitMarginPercent: number;
	costToRevenuePercent: number;
	balanceStatus: 'profit' | 'breakeven' | 'loss';
	marginalProfit: number;
	marginalCost: number;
	/** Kết quả đánh giá từng sản phẩm */
	productResults: ProductEvaluation[];
	/** Sản phẩm đang chọn để soi đường cầu & giá tối ưu */
	selectedProductResult: ProductEvaluation | null;
	/** Kết quả khớp hàm cầu của sản phẩm đang chọn */
	demandFit: RegressionResult | null;
	demandFitError: string | null;
	quantityBreakEven: BreakEvenQuantityAnalysis;
	priceBreakEven: BreakEvenPriceAnalysis;
	errorPropagation: ErrorPropagationResult;
	sensitivity: SensitivityItem[];
	quantitySeries: BreakEvenChartPoint[];
	priceSeries: PriceChartPoint[];
}
