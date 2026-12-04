import type {
	ErrorPropagationResult,
	InterpolationMethod,
	Point2D,
	RegressionModelType,
	RegressionResult,
	RootFindingResult
} from '#lib/math';

export type DemandMode = 'fixed' | 'fitted';

export interface ProductRevenueInput {
	productName: string;
	/** Giá bán sản phẩm p (VND/sp) */
	price: number;
	/** Sản lượng tiêu thụ dự kiến x (sp/tháng) - dùng khi demandMode = 'fixed' */
	expectedQuantity: number;
	/** Chế độ tính sản lượng: cố định hoặc ước lượng theo hàm cầu x = D(p) */
	demandMode: DemandMode;
	/** Dạng hàm hồi quy Bình phương tối thiểu cho x = D(p) */
	demandModelType: Exclude<RegressionModelType, 'polynomial'>;
	/** Tập điểm ước lượng (x = giá bán p, y = sản lượng x) để khớp hàm cầu */
	demandSamples: Point2D[];
}

export interface CostGroupAInput {
	/** Giá nhập đơn vị chuẩn (VND/sp) */
	unitPurchaseCost: number;
	/** Bật bảng giá chiết khấu theo sản lượng/lô nhập (dùng nội suy) */
	useTieredWholesale: boolean;
	interpolationMethod: InterpolationMethod;
	/** Bảng giá nhập: x = số lượng, y = đơn giá nhập (VND/sp) */
	wholesaleTiers: Point2D[];
	/** Chi phí cố định cho mỗi lần đặt/nhập hàng (VND/lần) */
	orderProcessingCost: number;
}

export interface CostGroupBInput {
	/** Chi phí vận chuyển/đóng gói trên mỗi sản phẩm (VND/sp) */
	shippingCostPerUnit: number;
	/** Chi phí lưu kho, bảo quản trên mỗi sản phẩm tồn kho bình quân (VND/sp/tháng) */
	storageCostPerUnit: number;
	/** Tỷ lệ hao hụt, hư hỏng hàng hóa (%) */
	spoilageRatePercent: number;
	/** Chi phí thuê kho bãi cố định (VND/tháng) */
	warehouseFixedCost: number;
}

export interface CostGroupCInput {
	/** Thuê mặt bằng điểm bán (VND/tháng) */
	rentCost: number;
	/** Chi phí nhân sự vận hành (VND/tháng) */
	staffCost: number;
	/** Điện, nước, phần mềm POS (VND/tháng) */
	utilitiesCost: number;
	/** Phí sàn TMĐT / phí thanh toán (% doanh thu) */
	platformFeePercent: number;
}

export interface CostGroupDInput {
	/** Chi phí quản lý, marketing cố định (VND/tháng) */
	managementCost: number;
	/** Chi phí tài chính, lãi vay vốn lưu động (VND/tháng) */
	financialInterestCost: number;
	/** Tỷ lệ dự phòng rủi ro, hoàn hàng (% doanh thu) */
	riskReservePercent: number;
	/** Thuế khoán / thuế doanh thu (% doanh thu) */
	taxPercent: number;
}

export interface AdjustmentFactorsInput {
	/** Bật/tắt nhóm yếu tố điều chỉnh nâng cao (T, Q, S) */
	enabled: boolean;
	/** Chu kỳ nhập hàng T (ngày/lần nhập) */
	importCycleDays: number;
	/** Số lượng hàng mỗi lần nhập Q (sản phẩm/lần) */
	batchQuantity: number;
	/** Quy mô hoạt động S (hệ số, mặc định 1.0 = 1 điểm bán chuẩn) */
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
	product: ProductRevenueInput;
	costA: CostGroupAInput;
	costB: CostGroupBInput;
	costC: CostGroupCInput;
	costD: CostGroupDInput;
	adjustments: AdjustmentFactorsInput;
	uncertainty: UncertaintyInput;
	solverTolerance: number;
}

export interface CostBreakdown {
	groupA: number;
	groupB: number;
	groupC: number;
	groupD: number;
	total: number;
	effectiveUnitPurchaseCost: number;
	ordersPerMonth: number;
	averageInventory: number;
	scaleMultiplier: number;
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
	breakEvenQuantity: number | null;
	status: 'reachable' | 'always-profitable' | 'unreachable';
	/** Tỷ lệ hoàn thành mục tiêu hòa vốn = (x_dự_kiến / x*) * 100 (%) */
	attainmentPercent: number;
	/** Biên an toàn = (x_dự_kiến - x*) / x_dự_kiến (%) */
	safetyMarginPercent: number | null;
	/** Chênh lệch sản lượng so với điểm hòa vốn */
	quantityGap: number | null;
	comparison: MethodComparison | null;
	note: string;
}

export interface BreakEvenPriceAnalysis {
	enabled: boolean;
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
	/** Thay đổi lợi nhuận khi yếu tố giảm 10% */
	profitAtMinus10: number;
	/** Thay đổi lợi nhuận khi yếu tố tăng 10% */
	profitAtPlus10: number;
	/** Biên độ tác động tuyệt đối */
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
	/** Sản lượng thực tế sử dụng để tính toán (từ input cố định hoặc D(p)) */
	effectiveQuantity: number;
	revenue: number;
	costs: CostBreakdown;
	profit: number;
	profitMarginPercent: number;
	balanceStatus: 'profit' | 'breakeven' | 'loss';
	/** Đạo hàm số: lợi nhuận biên theo sản lượng dP/dx và chi phí biên dC/dx */
	marginalProfit: number;
	marginalCost: number;
	/** Kết quả khớp hàm cầu D(p) bằng Bình phương tối thiểu */
	demandFit: RegressionResult | null;
	demandFitError: string | null;
	/** Điểm cân bằng tài chính theo sản lượng x* */
	quantityBreakEven: BreakEvenQuantityAnalysis;
	/** Phân tích khoảng giá hòa vốn & giá tối ưu (khi bật hàm cầu D(p)) */
	priceBreakEven: BreakEvenPriceAnalysis;
	/** Sai số truyền lan cho lợi nhuận P */
	errorPropagation: ErrorPropagationResult;
	/** Phân tích độ nhạy ±10% (Tornado) */
	sensitivity: SensitivityItem[];
	/** Dữ liệu dựng biểu đồ (tính sẵn ở TS, Svelte chỉ render) */
	quantitySeries: BreakEvenChartPoint[];
	priceSeries: PriceChartPoint[];
}
