/**
 * Giải gần đúng phương trình phi tuyến f(x) = 0.
 * Cài đặt 3 phương pháp kinh điển:
 * 1. Chia đôi (Bisection)
 * 2. Dây cung (Secant)
 * 3. Tiếp tuyến (Newton-Raphson)
 * Kèm bộ quét khoảng tách nghiệm (Bracket Scanner) để phát hiện nhiều nghiệm (vd: 2 điểm hòa vốn theo giá).
 */

import { numericalDerivative } from './calculus';
import type { IterationStep, RootFindingOptions, RootFindingResult } from './types';

const DEFAULT_TOL = 1e-6;
const DEFAULT_MAX_ITER = 80;

/**
 * Quét khoảng [min, max] để tìm các đoạn con [a, b] có sự đổi dấu f(a) * f(b) <= 0.
 */
export function findSignChangeBrackets(
	fn: (x: number) => number,
	min: number,
	max: number,
	samples = 240
): [number, number][] {
	if (max <= min || samples < 2) return [];
	const brackets: [number, number][] = [];
	const step = (max - min) / samples;

	let prevX = min;
	let prevF = fn(prevX);

	for (let i = 1; i <= samples; i++) {
		const currX = i === samples ? max : min + i * step;
		const currF = fn(currX);

		if (Number.isFinite(prevF) && Number.isFinite(currF)) {
			if (prevF === 0) {
				brackets.push([prevX, currX]);
			} else if (prevF * currF < 0 || (currF === 0 && i === samples)) {
				brackets.push([prevX, currX]);
			}
		}

		prevX = currX;
		prevF = currF;
	}

	return brackets;
}

/**
 * 1. Phương pháp Chia đôi (Bisection Method) trên khoảng cách ly [a, b] với f(a)*f(b) <= 0.
 */
export function bisection(
	fn: (x: number) => number,
	a: number,
	b: number,
	options: RootFindingOptions = {}
): RootFindingResult {
	const tolerance = options.tolerance ?? DEFAULT_TOL;
	const maxIterations = options.maxIterations ?? DEFAULT_MAX_ITER;
	const history: IterationStep[] = [];

	let left = a;
	let right = b;
	let fLeft = fn(left);
	let fRight = fn(right);

	if (!Number.isFinite(fLeft) || !Number.isFinite(fRight)) {
		return {
			method: 'bisection',
			converged: false,
			root: null,
			fx: null,
			iterations: 0,
			estimatedError: Number.POSITIVE_INFINITY,
			history,
			reason: 'Giá trị hàm tại biên không xác định.'
		};
	}

	if (Math.abs(fLeft) <= tolerance) {
		return {
			method: 'bisection',
			converged: true,
			root: left,
			fx: fLeft,
			iterations: 0,
			estimatedError: 0,
			history: [{ iteration: 0, x: left, fx: fLeft, error: 0, bracket: [left, right] }]
		};
	}

	if (Math.abs(fRight) <= tolerance) {
		return {
			method: 'bisection',
			converged: true,
			root: right,
			fx: fRight,
			iterations: 0,
			estimatedError: 0,
			history: [{ iteration: 0, x: right, fx: fRight, error: 0, bracket: [left, right] }]
		};
	}

	if (fLeft * fRight > 0) {
		return {
			method: 'bisection',
			converged: false,
			root: null,
			fx: null,
			iterations: 0,
			estimatedError: Number.POSITIVE_INFINITY,
			history,
			reason: 'Không có sự đổi dấu trên khoảng đã chọn (f(a)·f(b) > 0).'
		};
	}

	let mid = (left + right) / 2;
	let fMid = fn(mid);

	for (let iter = 1; iter <= maxIterations; iter++) {
		mid = (left + right) / 2;
		fMid = fn(mid);
		const error = Math.abs(right - left) / 2;

		history.push({
			iteration: iter,
			x: mid,
			fx: fMid,
			error,
			bracket: [left, right]
		});

		if (Math.abs(fMid) <= tolerance || error <= tolerance) {
			return {
				method: 'bisection',
				converged: true,
				root: mid,
				fx: fMid,
				iterations: iter,
				estimatedError: error,
				history
			};
		}

		if (fLeft * fMid < 0) {
			right = mid;
			fRight = fMid;
		} else {
			left = mid;
			fLeft = fMid;
		}
	}

	return {
		method: 'bisection',
		converged: false,
		root: mid,
		fx: fMid,
		iterations: maxIterations,
		estimatedError: Math.abs(right - left) / 2,
		history,
		reason: 'Đạt số vòng lặp tối đa trước khi đạt sai số yêu cầu.'
	};
}

/**
 * 2. Phương pháp Dây cung (Secant Method) từ hai xấp xỉ ban đầu x0, x1.
 */
export function secant(
	fn: (x: number) => number,
	x0: number,
	x1: number,
	options: RootFindingOptions = {}
): RootFindingResult {
	const tolerance = options.tolerance ?? DEFAULT_TOL;
	const maxIterations = options.maxIterations ?? DEFAULT_MAX_ITER;
	const history: IterationStep[] = [];

	let prevX = x0;
	let currX = x1;
	let prevF = fn(prevX);
	let currF = fn(currX);

	for (let iter = 1; iter <= maxIterations; iter++) {
		const denom = currF - prevF;
		if (!Number.isFinite(denom) || Math.abs(denom) < 1e-14) {
			return {
				method: 'secant',
				converged: Math.abs(currF) <= tolerance,
				root: Math.abs(currF) <= tolerance ? currX : null,
				fx: currF,
				iterations: iter - 1,
				estimatedError: Math.abs(currX - prevX),
				history,
				reason: 'Mẫu số f(x_k) - f(x_{k-1}) tiến về 0.'
			};
		}

		const nextX = currX - (currF * (currX - prevX)) / denom;
		const nextF = fn(nextX);
		const error = Math.abs(nextX - currX);

		history.push({
			iteration: iter,
			x: nextX,
			fx: nextF,
			error,
			bracket: [prevX, currX]
		});

		if (!Number.isFinite(nextX) || !Number.isFinite(nextF)) {
			return {
				method: 'secant',
				converged: false,
				root: null,
				fx: null,
				iterations: iter,
				estimatedError: Number.POSITIVE_INFINITY,
				history,
				reason: 'Thuật toán phân kỳ (giá trị không hữu hạn).'
			};
		}

		if (Math.abs(nextF) <= tolerance || error <= tolerance) {
			return {
				method: 'secant',
				converged: true,
				root: nextX,
				fx: nextF,
				iterations: iter,
				estimatedError: error,
				history
			};
		}

		prevX = currX;
		prevF = currF;
		currX = nextX;
		currF = nextF;
	}

	return {
		method: 'secant',
		converged: false,
		root: currX,
		fx: currF,
		iterations: maxIterations,
		estimatedError: Math.abs(currX - prevX),
		history,
		reason: 'Đạt số vòng lặp tối đa.'
	};
}

/**
 * 3. Phương pháp Tiếp tuyến (Newton-Raphson) từ điểm khởi tạo x0.
 * Nếu không truyền đạo hàm giải tích dfn, tự động tính bằng sai phân trung tâm.
 */
export function newtonRaphson(
	fn: (x: number) => number,
	x0: number,
	options: RootFindingOptions & { dfn?: (x: number) => number } = {}
): RootFindingResult {
	const tolerance = options.tolerance ?? DEFAULT_TOL;
	const maxIterations = options.maxIterations ?? DEFAULT_MAX_ITER;
	const dfn = options.dfn ?? ((x: number) => numericalDerivative(fn, x));
	const history: IterationStep[] = [];

	let currX = x0;

	for (let iter = 1; iter <= maxIterations; iter++) {
		const fx = fn(currX);
		const dfx = dfn(currX);

		if (!Number.isFinite(fx) || !Number.isFinite(dfx) || Math.abs(dfx) < 1e-12) {
			return {
				method: 'newton',
				converged: Math.abs(fx) <= tolerance,
				root: Math.abs(fx) <= tolerance ? currX : null,
				fx,
				iterations: iter - 1,
				estimatedError: Number.POSITIVE_INFINITY,
				history,
				reason: 'Đạo hàm f\'(x) tiến về 0 hoặc không xác định.'
			};
		}

		const nextX = currX - fx / dfx;
		const nextF = fn(nextX);
		const error = Math.abs(nextX - currX);

		history.push({
			iteration: iter,
			x: nextX,
			fx: nextF,
			error
		});

		if (!Number.isFinite(nextX) || !Number.isFinite(nextF)) {
			return {
				method: 'newton',
				converged: false,
				root: null,
				fx: null,
				iterations: iter,
				estimatedError: Number.POSITIVE_INFINITY,
				history,
				reason: 'Thuật toán phân kỳ.'
			};
		}

		if (Math.abs(nextF) <= tolerance || error <= tolerance) {
			return {
				method: 'newton',
				converged: true,
				root: nextX,
				fx: nextF,
				iterations: iter,
				estimatedError: error,
				history
			};
		}

		currX = nextX;
	}

	return {
		method: 'newton',
		converged: false,
		root: currX,
		fx: fn(currX),
		iterations: maxIterations,
		estimatedError: history.at(-1)?.error ?? Number.POSITIVE_INFINITY,
		history,
		reason: 'Đạt số vòng lặp tối đa.'
	};
}

/**
 * So sánh đồng thời cả 3 phương pháp (Chia đôi, Dây cung, Newton-Raphson) trên cùng một khoảng nghiệm [a, b].
 */
export function compareRootMethods(
	fn: (x: number) => number,
	a: number,
	b: number,
	options: RootFindingOptions = {}
): {
	bisection: RootFindingResult;
	secant: RootFindingResult;
	newton: RootFindingResult;
} {
	const mid = (a + b) / 2;
	return {
		bisection: bisection(fn, a, b, options),
		secant: secant(fn, a, b, options),
		newton: newtonRaphson(fn, mid, options)
	};
}
