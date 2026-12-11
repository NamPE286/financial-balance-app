import { describe, expect, it } from 'vitest';
import {
	bisection,
	buildCubicSplineInterpolation,
	buildNewtonInterpolation,
	buildPiecewiseLinearInterpolation,
	compareRootMethods,
	fitExponentialLeastSquares,
	fitLinearLeastSquares,
	fitPolynomialLeastSquares,
	fitPowerLeastSquares,
	goldenSectionMaximize,
	splineLeaveOneOut,
	newtonRaphson,
	numericalDerivative,
	propagateError,
	secant,
	simpsonIntegrate,
	solveLinearSystem
} from './index';

describe('Linear Algebra (Gaussian Elimination)', () => {
	it('solves 3x3 linear system accurately with partial pivoting', () => {
		const A = [
			[0, 2, 1],
			[1, -2, -3],
			[-1, 1, 2]
		];
		const b = [-8, 0, 3];
		const x = solveLinearSystem(A, b);
		expect(x[0]).toBeCloseTo(-4, 6);
		expect(x[1]).toBeCloseTo(-5, 6);
		expect(x[2]).toBeCloseTo(2, 6);
	});
});

describe('Nonlinear Root Finding', () => {
	const fn = (x: number) => x * x - 2;

	it('converges to sqrt(2) across Bisection, Secant, and Newton-Raphson', () => {
		const b = bisection(fn, 1, 2, { tolerance: 1e-7 });
		const s = secant(fn, 1, 2, { tolerance: 1e-7 });
		const n = newtonRaphson(fn, 1.5, { tolerance: 1e-7 });

		expect(b.converged).toBe(true);
		expect(s.converged).toBe(true);
		expect(n.converged).toBe(true);
		expect(b.root).toBeCloseTo(Math.SQRT2, 6);
		expect(s.root).toBeCloseTo(Math.SQRT2, 6);
		expect(n.root).toBeCloseTo(Math.SQRT2, 6);
		expect(n.iterations).toBeLessThan(b.iterations);
	});

	it('compares all 3 methods cleanly on a bracket', () => {
		const res = compareRootMethods((x) => x ** 3 - x - 2, 1, 2, { tolerance: 1e-6 });
		expect(res.bisection.root).toBeCloseTo(1.5213797, 5);
		expect(res.secant.root).toBeCloseTo(1.5213797, 5);
		expect(res.newton.root).toBeCloseTo(1.5213797, 5);
	});
});

describe('Least Squares Regression', () => {
	it('fits exact linear function with R² = 1', () => {
		const pts = [
			{ x: 1, y: 5 },
			{ x: 2, y: 8 },
			{ x: 3, y: 11 },
			{ x: 4, y: 14 }
		];
		const fit = fitLinearLeastSquares(pts);
		expect(fit.coefficients[0]).toBeCloseTo(2, 6);
		expect(fit.coefficients[1]).toBeCloseTo(3, 6);
		expect(fit.rSquared).toBeCloseTo(1, 6);
	});

	it('fits quadratic polynomial via Normal Equations', () => {
		const pts = [0, 1, 2, 3, 4].map((x) => ({ x, y: 1 + 2 * x + 3 * x * x }));
		const fit = fitPolynomialLeastSquares(pts, 2);
		expect(fit.evaluate(2.5)).toBeCloseTo(1 + 5 + 3 * 6.25, 5);
		expect(fit.rSquared).toBeCloseTo(1, 6);
	});

	it('fits power and exponential demand functions', () => {
		const powerPts = [10, 20, 40, 80].map((p) => ({ x: p, y: 1000 * Math.pow(p, -1.5) }));
		const powerFit = fitPowerLeastSquares(powerPts);
		expect(powerFit.coefficients[0]).toBeCloseTo(1000, 3);
		expect(powerFit.coefficients[1]).toBeCloseTo(-1.5, 5);

		const expPts = [1, 2, 3, 4].map((p) => ({ x: p, y: 500 * Math.exp(-0.25 * p) }));
		const expFit = fitExponentialLeastSquares(expPts);
		expect(expFit.coefficients[0]).toBeCloseTo(500, 3);
		expect(expFit.coefficients[1]).toBeCloseTo(-0.25, 5);
	});
});

describe('Interpolation', () => {
	const pts = [
		{ x: 0, y: 0 },
		{ x: 1, y: 1 },
		{ x: 2, y: 4 },
		{ x: 3, y: 9 }
	];

	it('matches exact knot values across Piecewise Linear, Newton, and Cubic Spline', () => {
		const lin = buildPiecewiseLinearInterpolation(pts);
		const newt = buildNewtonInterpolation(pts);
		const spline = buildCubicSplineInterpolation(pts);

		expect(lin.evaluate(1.5)).toBeCloseTo(2.5, 6);
		expect(newt.evaluate(1.5)).toBeCloseTo(2.25, 6);
		for (const p of pts) {
			expect(spline.evaluate(p.x)).toBeCloseTo(p.y, 6);
		}
		expect(spline.evaluate(1.5)).toBeGreaterThan(2.0);
		expect(spline.evaluate(1.5)).toBeLessThan(2.6);
	});
});

describe('Calculus & Error Propagation', () => {
	it('computes numerical derivative, Simpson integral, and Golden Section max', () => {
		expect(numericalDerivative((x) => x * x * x, 2)).toBeCloseTo(12, 4);
		expect(simpsonIntegrate((x) => x * x, 0, 3, 20)).toBeCloseTo(9, 6);
		const opt = goldenSectionMaximize((x) => -(x - 4) * (x - 4) + 10, 0, 10, 1e-5);
		expect(opt.xOpt).toBeCloseTo(4, 4);
		expect(opt.fOpt).toBeCloseTo(10, 5);
	});

	it('propagates linear and RSS uncertainty accurately', () => {
		// f(a, b) = 2a + 3b, Δa = 0.5, Δb = 1 -> Δf_max = 2*0.5 + 3*1 = 4, RSS = sqrt(1 + 9)
		const err = propagateError(
			[
				{ name: 'a', label: 'A', value: 10, delta: 0.5 },
				{ name: 'b', label: 'B', value: 5, delta: 1 }
			],
			(v) => 2 * v.a + 3 * v.b
		);
		expect(err.nominalValue).toBeCloseTo(35, 6);
		expect(err.maxAbsoluteError).toBeCloseTo(4, 4);
		expect(err.rssAbsoluteError).toBeCloseTo(Math.sqrt(10), 4);
	});
});

describe('Natural Cubic Spline segments & leave-one-out', () => {
	it('exposes C² segments that reproduce knots and natural end conditions', () => {
		const pts = [
			{ x: 0, y: 1 },
			{ x: 1, y: 3 },
			{ x: 2, y: 2 },
			{ x: 4, y: 5 }
		];
		const spline = buildCubicSplineInterpolation(pts);
		const segs = spline.segments!;
		expect(segs).toHaveLength(3);
		// S''(x0) = 2c_0 = 0 (biên tự nhiên)
		expect(segs[0].c).toBeCloseTo(0, 9);
		for (let k = 0; k < segs.length - 1; k++) {
			const s = segs[k];
			const h = s.x1 - s.x0;
			const yEnd = s.a + s.b * h + s.c * h * h + s.d * h ** 3;
			const dEnd = s.b + 2 * s.c * h + 3 * s.d * h * h;
			expect(yEnd).toBeCloseTo(segs[k + 1].a, 9); // liên tục C⁰
			expect(dEnd).toBeCloseTo(segs[k + 1].b, 9); // liên tục C¹
		}
		expect(spline.evaluate(2)).toBe(2);
	});

	it('measures leave-one-out error only on interior knots', () => {
		const linear = [1, 2, 3, 4, 5].map((x) => ({ x, y: 2 * x + 1 }));
		const loo = splineLeaveOneOut(linear)!;
		expect(loo.tested).toBe(3);
		expect(loo.maxPercent).toBeLessThan(1e-9);
		expect(splineLeaveOneOut(linear.slice(0, 2))).toBeNull();
	});
});
