/**
 * Nội suy dữ liệu rời rạc (dùng cho bảng chiết khấu giá vốn, bảng bậc chi phí logistics...).
 * Hỗ trợ:
 * 1. Nội suy tuyến tính từng đoạn (Piecewise Linear) — an toàn, không dao động Runge
 * 2. Đa thức nội suy Newton (tỷ sai phân — Divided Differences)
 * 3. Natural Cubic Spline (Spline bậc 3 tự nhiên — trơn C², giải hệ 3 đường chéo bằng Khử Gauss)
 */

import { solveLinearSystem } from './linear-algebra';
import type { InterpolationMethod, InterpolationResult, Point2D } from './types';

function sanitizeSortedPoints(points: Point2D[]): Point2D[] {
	const sorted = [...points]
		.filter((p) => Number.isFinite(p.x) && Number.isFinite(p.y))
		.sort((a, b) => a.x - b.x);

	// Loại bỏ các mốc x trùng lặp (giữ mốc sau cùng)
	const deduped: Point2D[] = [];
	for (const pt of sorted) {
		const last = deduped.at(-1);
		if (last && Math.abs(last.x - pt.x) < 1e-12) {
			deduped[deduped.length - 1] = pt;
		} else {
			deduped.push(pt);
		}
	}
	return deduped;
}

/**
 * 1. Nội suy tuyến tính từng đoạn (có kẹp biên để tránh ngoại suy âm vô lý).
 */
export function buildPiecewiseLinearInterpolation(points: Point2D[]): InterpolationResult {
	const pts = sanitizeSortedPoints(points);
	if (pts.length === 0) {
		return { method: 'piecewise-linear', points: [], evaluate: () => 0 };
	}
	if (pts.length === 1) {
		return { method: 'piecewise-linear', points: pts, evaluate: () => pts[0].y };
	}

	const evaluate = (x: number): number => {
		if (x <= pts[0].x) return pts[0].y;
		if (x >= pts[pts.length - 1].x) return pts[pts.length - 1].y;

		for (let i = 0; i < pts.length - 1; i++) {
			const p0 = pts[i];
			const p1 = pts[i + 1];
			if (x >= p0.x && x <= p1.x) {
				const t = (x - p0.x) / (p1.x - p0.x);
				return p0.y + t * (p1.y - p0.y);
			}
		}
		return pts[pts.length - 1].y;
	};

	return { method: 'piecewise-linear', points: pts, evaluate };
}

/**
 * 2. Đa thức nội suy Newton sử dụng bảng tỷ sai phân (Divided Differences).
 */
export function buildNewtonInterpolation(points: Point2D[]): InterpolationResult {
	const pts = sanitizeSortedPoints(points);
	const n = pts.length;
	if (n === 0) {
		return { method: 'newton', points: [], evaluate: () => 0 };
	}
	if (n === 1) {
		return { method: 'newton', points: pts, evaluate: () => pts[0].y };
	}

	// Bảng tỷ sai phân cấp k
	const coef = pts.map((p) => p.y);
	for (let j = 1; j < n; j++) {
		for (let i = n - 1; i >= j; i--) {
			coef[i] = (coef[i] - coef[i - 1]) / (pts[i].x - pts[i - j].x);
		}
	}

	const evaluate = (x: number): number => {
		const clampedX = Math.max(pts[0].x, Math.min(pts[n - 1].x, x));
		let acc = coef[n - 1];
		for (let i = n - 2; i >= 0; i--) {
			acc = acc * (clampedX - pts[i].x) + coef[i];
		}
		return acc;
	};

	return { method: 'newton', points: pts, evaluate };
}

/**
 * 3. Nội suy Cubic Spline tự nhiên (Natural Cubic Spline: S''(x0) = S''(xn) = 0).
 */
export function buildCubicSplineInterpolation(points: Point2D[]): InterpolationResult {
	const pts = sanitizeSortedPoints(points);
	const n = pts.length;
	if (n < 3) {
		return buildPiecewiseLinearInterpolation(pts);
	}

	const h: number[] = [];
	for (let i = 0; i < n - 1; i++) {
		h.push(pts[i + 1].x - pts[i].x);
	}

	// Lập hệ phương trình tìm các đạo hàm cấp 2 tại nút: c_0, c_1, ..., c_{n-1}
	const matrixA: number[][] = Array.from({ length: n }, () => new Array<number>(n).fill(0));
	const vectorB = new Array<number>(n).fill(0);

	matrixA[0][0] = 1;
	matrixA[n - 1][n - 1] = 1;

	for (let i = 1; i < n - 1; i++) {
		matrixA[i][i - 1] = h[i - 1];
		matrixA[i][i] = 2 * (h[i - 1] + h[i]);
		matrixA[i][i + 1] = h[i];
		vectorB[i] =
			3 * ((pts[i + 1].y - pts[i].y) / h[i] - (pts[i].y - pts[i - 1].y) / h[i - 1]);
	}

	const c = solveLinearSystem(matrixA, vectorB);
	const a = pts.map((p) => p.y);
	const b = new Array<number>(n - 1).fill(0);
	const d = new Array<number>(n - 1).fill(0);

	for (let i = 0; i < n - 1; i++) {
		b[i] = (a[i + 1] - a[i]) / h[i] - (h[i] * (2 * c[i] + c[i + 1])) / 3;
		d[i] = (c[i + 1] - c[i]) / (3 * h[i]);
	}

	const evaluate = (x: number): number => {
		if (x <= pts[0].x) return pts[0].y;
		if (x >= pts[n - 1].x) return pts[n - 1].y;

		let seg = n - 2;
		for (let i = 0; i < n - 1; i++) {
			if (x >= pts[i].x && x <= pts[i + 1].x) {
				seg = i;
				break;
			}
		}

		const dx = x - pts[seg].x;
		return a[seg] + b[seg] * dx + c[seg] * dx * dx + d[seg] * dx * dx * dx;
	};

	return { method: 'cubic-spline', points: pts, evaluate };
}

export function buildInterpolation(
	points: Point2D[],
	method: InterpolationMethod = 'cubic-spline'
): InterpolationResult {
	switch (method) {
		case 'piecewise-linear':
			return buildPiecewiseLinearInterpolation(points);
		case 'newton':
			return buildNewtonInterpolation(points);
		case 'cubic-spline':
			return buildCubicSplineInterpolation(points);
	}
}
