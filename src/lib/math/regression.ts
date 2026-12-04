/**
 * Xấp xỉ hàm bằng phương pháp Bình phương tối thiểu (Least Squares).
 * Hỗ trợ:
 * - Hồi quy tuyến tính: y = a + b*x
 * - Hồi quy đa thức bậc k: y = c0 + c1*x + ... + ck*x^k (giải hệ phương trình chuẩn bằng Khử Gauss)
 * - Hồi quy hàm lũy thừa (hàm cầu co giãn không đổi): y = a * x^b (tuyến tính hóa log-log)
 * - Hồi quy hàm mũ: y = a * e^(b*x) (tuyến tính hóa bán logarit)
 */

import { solveLinearSystem } from './linear-algebra';
import type { Point2D, RegressionModelType, RegressionResult } from './types';

function computeFitMetrics(
	points: Point2D[],
	evaluate: (x: number) => number
): { rSquared: number; rmse: number } {
	const n = points.length;
	if (n === 0) return { rSquared: 0, rmse: 0 };

	const meanY = points.reduce((acc, p) => acc + p.y, 0) / n;
	let ssRes = 0;
	let ssTot = 0;

	for (const p of points) {
		const predicted = evaluate(p.x);
		const diff = p.y - predicted;
		ssRes += diff * diff;
		ssTot += (p.y - meanY) * (p.y - meanY);
	}

	const rmse = Math.sqrt(ssRes / n);
	const rSquared = ssTot < 1e-12 ? (ssRes < 1e-12 ? 1 : 0) : Math.max(0, 1 - ssRes / ssTot);
	return { rSquared, rmse };
}

function fmtCoef(value: number): string {
	const abs = Math.abs(value);
	if (abs === 0) return '0';
	if (abs >= 1000 || abs < 0.001) return value.toExponential(3);
	return value.toFixed(4).replace(/\.?0+$/, '');
}

/**
 * Hồi quy tuyến tính y = a + b * x bằng Bình phương tối thiểu.
 */
export function fitLinearLeastSquares(points: Point2D[]): RegressionResult {
	if (points.length < 2) {
		throw new Error('Cần ít nhất 2 điểm dữ liệu để khớp đường thẳng.');
	}

	const n = points.length;
	let sumX = 0;
	let sumY = 0;
	let sumXX = 0;
	let sumXY = 0;

	for (const p of points) {
		sumX += p.x;
		sumY += p.y;
		sumXX += p.x * p.x;
		sumXY += p.x * p.y;
	}

	const [a, b] = solveLinearSystem(
		[
			[n, sumX],
			[sumX, sumXX]
		],
		[sumY, sumXY]
	);

	const evaluate = (x: number) => a + b * x;
	const { rSquared, rmse } = computeFitMetrics(points, evaluate);
	const sign = b >= 0 ? '+' : '-';

	return {
		modelType: 'linear',
		coefficients: [a, b],
		equationLabel: `y = ${fmtCoef(a)} ${sign} ${fmtCoef(Math.abs(b))}·x`,
		rSquared,
		rmse,
		evaluate
	};
}

/**
 * Hồi quy đa thức bậc k: y = c0 + c1*x + ... + ck*x^k
 * Xây dựng hệ phương trình chuẩn (Normal Equations) và giải bằng Khử Gauss.
 */
export function fitPolynomialLeastSquares(points: Point2D[], degree = 2): RegressionResult {
	const d = Math.max(1, Math.min(degree, points.length - 1));
	if (points.length <= d) {
		throw new Error(`Cần ít nhất ${d + 1} điểm dữ liệu cho đa thức bậc ${d}.`);
	}

	const m = d + 1;
	const matrixA: number[][] = Array.from({ length: m }, () => new Array<number>(m).fill(0));
	const vectorB = new Array<number>(m).fill(0);

	// Tính trước tổng lũy thừa x^k để tiết kiệm phép nhân
	const powerSums = new Array<number>(2 * d + 1).fill(0);
	for (const p of points) {
		let px = 1;
		for (let k = 0; k <= 2 * d; k++) {
			powerSums[k] += px;
			px *= p.x;
		}
		let py = p.y;
		for (let row = 0; row < m; row++) {
			vectorB[row] += py;
			py *= p.x;
		}
	}

	for (let row = 0; row < m; row++) {
		for (let col = 0; col < m; col++) {
			matrixA[row][col] = powerSums[row + col];
		}
	}

	const coefficients = solveLinearSystem(matrixA, vectorB);
	const evaluate = (x: number) => {
		// Lược đồ Horner đánh giá đa thức ổn định số học
		let result = 0;
		for (let i = coefficients.length - 1; i >= 0; i--) {
			result = result * x + coefficients[i];
		}
		return result;
	};

	const { rSquared, rmse } = computeFitMetrics(points, evaluate);
	const terms = coefficients
		.map((c, idx) => {
			const absStr = fmtCoef(Math.abs(c));
			const prefix = idx === 0 ? (c < 0 ? '-' : '') : c >= 0 ? ' + ' : ' - ';
			if (idx === 0) return `${prefix}${absStr}`;
			if (idx === 1) return `${prefix}${absStr}·x`;
			return `${prefix}${absStr}·x^${idx}`;
		})
		.join('');

	return {
		modelType: 'polynomial',
		coefficients,
		equationLabel: `y = ${terms}`,
		rSquared,
		rmse,
		evaluate
	};
}

/**
 * Hồi quy hàm lũy thừa (Constant-Elasticity Demand): y = a * x^b
 * Tuyến tính hóa: ln(y) = ln(a) + b * ln(x)
 */
export function fitPowerLeastSquares(points: Point2D[]): RegressionResult {
	const positivePoints = points.filter((p) => p.x > 0 && p.y > 0);
	if (positivePoints.length < 2) {
		throw new Error('Hàm lũy thừa yêu cầu ít nhất 2 điểm dữ liệu dương (x > 0, y > 0).');
	}

	const logPoints: Point2D[] = positivePoints.map((p) => ({
		x: Math.log(p.x),
		y: Math.log(p.y)
	}));

	const linearFit = fitLinearLeastSquares(logPoints);
	const a = Math.exp(linearFit.coefficients[0]);
	const b = linearFit.coefficients[1];

	const evaluate = (x: number) => (x <= 0 ? 0 : a * Math.pow(x, b));
	const { rSquared, rmse } = computeFitMetrics(positivePoints, evaluate);

	return {
		modelType: 'power',
		coefficients: [a, b],
		equationLabel: `y = ${fmtCoef(a)} · x^(${fmtCoef(b)})`,
		rSquared,
		rmse,
		evaluate
	};
}

/**
 * Hồi quy hàm mũ: y = a * e^(b * x)
 * Tuyến tính hóa: ln(y) = ln(a) + b * x
 */
export function fitExponentialLeastSquares(points: Point2D[]): RegressionResult {
	const positiveY = points.filter((p) => p.y > 0);
	if (positiveY.length < 2) {
		throw new Error('Hàm mũ yêu cầu ít nhất 2 điểm có y > 0.');
	}

	const semiLogPoints: Point2D[] = positiveY.map((p) => ({
		x: p.x,
		y: Math.log(p.y)
	}));

	const linearFit = fitLinearLeastSquares(semiLogPoints);
	const a = Math.exp(linearFit.coefficients[0]);
	const b = linearFit.coefficients[1];

	const evaluate = (x: number) => a * Math.exp(b * x);
	const { rSquared, rmse } = computeFitMetrics(positiveY, evaluate);

	return {
		modelType: 'exponential',
		coefficients: [a, b],
		equationLabel: `y = ${fmtCoef(a)} · e^(${fmtCoef(b)}·x)`,
		rSquared,
		rmse,
		evaluate
	};
}

/**
 * Hàm điều phối chung cho 4 loại mô hình hồi quy Bình phương tối thiểu.
 */
export function fitRegression(
	points: Point2D[],
	modelType: RegressionModelType,
	polynomialDegree = 2
): RegressionResult {
	switch (modelType) {
		case 'linear':
			return fitLinearLeastSquares(points);
		case 'power':
			return fitPowerLeastSquares(points);
		case 'exponential':
			return fitExponentialLeastSquares(points);
		case 'polynomial':
			return fitPolynomialLeastSquares(points, polynomialDegree);
	}
}
