/**
 * Tính gần đúng đạo hàm, tích phân và tìm cực trị hàm 1 biến.
 */

import type { OptimizationResult } from './types';

/**
 * Đạo hàm gần đúng bậc 1 bằng sai phân trung tâm O(h²):
 * f'(x) ≈ (f(x + h) - f(x - h)) / (2h)
 */
export function numericalDerivative(
	fn: (x: number) => number,
	x: number,
	step?: number
): number {
	const h = step ?? Math.max(1e-5, Math.abs(x) * 1e-5);
	return (fn(x + h) - fn(x - h)) / (2 * h);
}

/**
 * Đạo hàm gần đúng bậc 2 bằng sai phân trung tâm:
 * f''(x) ≈ (f(x + h) - 2f(x) + f(x - h)) / h²
 */
export function numericalSecondDerivative(
	fn: (x: number) => number,
	x: number,
	step?: number
): number {
	const h = step ?? Math.max(1e-4, Math.abs(x) * 1e-4);
	return (fn(x + h) - 2 * fn(x) + fn(x - h)) / (h * h);
}

/**
 * Tính tích phân xác định trên [a, b] bằng công thức Simpson 1/3 ghép.
 * Tự động điều chỉnh số đoạn chia n thành số chẵn dương.
 */
export function simpsonIntegrate(
	fn: (x: number) => number,
	a: number,
	b: number,
	segments = 100
): number {
	if (a === b) return 0;
	const n = Math.max(2, segments % 2 === 0 ? segments : segments + 1);
	const h = (b - a) / n;
	let sum = fn(a) + fn(b);

	for (let i = 1; i < n; i++) {
		const x = a + i * h;
		sum += (i % 2 === 0 ? 2 : 4) * fn(x);
	}

	return (h / 3) * sum;
}

/**
 * Tìm điểm cực đại của hàm 1 biến trên đoạn [a, b] bằng tìm kiếm tỷ lệ vàng
 * (Golden Section Search) — không cần đạo hàm giải tích và hội tụ ổn định.
 */
export function goldenSectionMaximize(
	fn: (x: number) => number,
	a: number,
	b: number,
	tolerance = 1e-4,
	maxIterations = 120
): OptimizationResult {
	const phi = (1 + Math.sqrt(5)) / 2;
	const resPhi = 2 - phi;

	let left = Math.min(a, b);
	let right = Math.max(a, b);

	let x1 = left + resPhi * (right - left);
	let x2 = right - resPhi * (right - left);
	let f1 = fn(x1);
	let f2 = fn(x2);

	let iterations = 0;
	while (Math.abs(right - left) > tolerance && iterations < maxIterations) {
		iterations++;
		if (f1 < f2) {
			left = x1;
			x1 = x2;
			f1 = f2;
			x2 = right - resPhi * (right - left);
			f2 = fn(x2);
		} else {
			right = x2;
			x2 = x1;
			f2 = f1;
			x1 = left + resPhi * (right - left);
			f1 = fn(x1);
		}
	}

	const xOpt = (left + right) / 2;
	return {
		converged: Math.abs(right - left) <= tolerance,
		xOpt,
		fOpt: fn(xOpt),
		iterations
	};
}
