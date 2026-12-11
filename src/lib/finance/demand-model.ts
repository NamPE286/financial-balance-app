import { buildCubicSplineInterpolation, splineLeaveOneOut, type Point2D } from '#lib/math';
import type { ProductItem, SplineFunctionSummary } from './types';

/**
 * Hàm nội suy spline của 1 sản phẩm (luôn bật — không có công tắc tắt / chọn phương pháp khác).
 * - Từ ≥ 3 mốc: Natural Cubic Spline (trơn C², giải hệ 3 đường chéo bằng Khử Gauss)
 * - Đúng 2 mốc: suy biến thành đoạn thẳng nối 2 mốc
 * - Ngoài [x_0, x_n]: KHÔNG ngoại suy, giá trị kẹp tại mốc biên
 */
export interface ProductSplineFunction {
	evaluate: (x: number) => number;
	summary: SplineFunctionSummary;
}

export function cleanKnots(points: Point2D[]): Point2D[] {
	return points.filter(
		(pt) => Number.isFinite(pt.x) && Number.isFinite(pt.y) && pt.x > 0 && pt.y > 0
	);
}

export function buildProductSpline(
	points: Point2D[],
	label: string
): ProductSplineFunction | null {
	const knots = cleanKnots(points);
	const distinctX = new Set(knots.map((k) => k.x));
	if (distinctX.size < 2) return null;

	const spline = buildCubicSplineInterpolation(knots);
	const xs = spline.points.map((p) => p.x);
	return {
		evaluate: (x: number) => {
			const v = spline.evaluate(x);
			return Number.isFinite(v) ? Math.max(0, v) : 0;
		},
		summary: {
			label,
			knotCount: spline.points.length,
			domain: [Math.min(...xs), Math.max(...xs)],
			segments: spline.segments ?? [],
			method: spline.points.length >= 3 ? 'cubic-spline' : 'piecewise-linear',
			leaveOneOut: splineLeaveOneOut(spline.points)
		}
	};
}

export interface DemandModelEvaluation {
	/** x = D(p): sản lượng theo giá bán */
	quantityAtPrice: (price: number) => number;
	spline: SplineFunctionSummary | null;
	note: string | null;
}

/**
 * Hàm sản lượng x = D(p) của sản phẩm nội suy Spline từ các mốc bán hàng (p, x).
 * Khi chưa đủ 2 mốc: dùng sản lượng dự kiến nhập tay (hằng số).
 */
export function buildDemandModel(product: ProductItem): DemandModelEvaluation {
	if (!product.active) {
		return { quantityAtPrice: () => 0, spline: null, note: null };
	}

	const fn = buildProductSpline(product.demandSamples, 'D(p)');
	if (!fn) {
		const fixedQ = Math.max(0, product.expectedQuantity);
		return {
			quantityAtPrice: () => fixedQ,
			spline: null,
			note: 'Chưa đủ 2 mốc bán hàng (giá > 0, sản lượng > 0): dùng sản lượng dự kiến nhập tay.'
		};
	}

	return {
		quantityAtPrice: (price: number) => (price <= 0 ? 0 : fn.evaluate(price)),
		spline: fn.summary,
		note: null
	};
}
