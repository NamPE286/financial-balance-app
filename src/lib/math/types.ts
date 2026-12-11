/**
 * Các kiểu dữ liệu chuẩn cho tầng Phương pháp tính (Numerical Methods).
 * Tầng này hoàn toàn độc lập với nghiệp vụ tài chính và giao diện.
 */

export interface Point2D {
	x: number;
	y: number;
}

export type RootMethod = 'bisection' | 'secant' | 'newton';

export interface IterationStep {
	iteration: number;
	x: number;
	fx: number;
	error: number;
	/** Cận trái/phải cho phương pháp chia đôi hoặc điểm trước đó cho dây cung */
	bracket?: [number, number];
}

export interface RootFindingOptions {
	tolerance?: number;
	maxIterations?: number;
}

export interface RootFindingResult {
	method: RootMethod;
	converged: boolean;
	root: number | null;
	fx: number | null;
	iterations: number;
	estimatedError: number;
	history: IterationStep[];
	reason?: string;
}

export type RegressionModelType = 'linear' | 'power' | 'exponential' | 'polynomial';

export interface RegressionResult {
	modelType: RegressionModelType;
	/** Hệ số đã khớp theo dạng phương trình tương ứng */
	coefficients: number[];
	/** Biểu thức toán học dễ đọc (vd: "D(p) = 420.5 - 0.0021p") */
	equationLabel: string;
	/** Hệ số xác định R² (0..1, càng gần 1 càng khớp) */
	rSquared: number;
	/** Sai số căn quân phương (RMSE) */
	rmse: number;
	/** Hàm dự báo y theo x */
	evaluate: (x: number) => number;
}

export type InterpolationMethod = 'piecewise-linear' | 'newton' | 'cubic-spline';

/** Hệ số 1 đoạn spline: S_k(x) = a + b·(x−x0) + c·(x−x0)² + d·(x−x0)³ trên [x0, x1] */
export interface SplineSegment {
	x0: number;
	x1: number;
	a: number;
	b: number;
	c: number;
	d: number;
}

export interface InterpolationResult {
	method: InterpolationMethod;
	points: Point2D[];
	evaluate: (x: number) => number;
	/** Chỉ có với Cubic Spline (n ≥ 3) hoặc tuyến tính từng đoạn (n = 2) */
	segments?: SplineSegment[];
}

/** Sai số kiểm chứng chéo bỏ-1-mốc (leave-one-out) tại các mốc trong */
export interface LeaveOneOutResult {
	/** Số mốc trong đã kiểm tra */
	tested: number;
	/** Trung bình |S₋ᵢ(xᵢ) − yᵢ| / |yᵢ| (%) */
	meanPercent: number;
	/** Lớn nhất |S₋ᵢ(xᵢ) − yᵢ| / |yᵢ| (%) */
	maxPercent: number;
}

export interface OptimizationResult {
	converged: boolean;
	xOpt: number;
	fOpt: number;
	iterations: number;
}

export interface ErrorPropagationTerm {
	name: string;
	label: string;
	value: number;
	delta: number;
	partialDerivative: number;
	contribution: number;
	sharePercent: number;
}

export interface ErrorPropagationResult {
	nominalValue: number;
	/** Tổng sai số tuyến tính (worst-case): sum(|df/dx_i| * dx_i) */
	maxAbsoluteError: number;
	/** Sai số căn bậc hai tổng bình phương (RSS / thống kê độc lập) */
	rssAbsoluteError: number;
	relativeErrorPercent: number;
	terms: ErrorPropagationTerm[];
}
