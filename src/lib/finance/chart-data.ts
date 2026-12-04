/**
 * Tầng tính toán tọa độ SVG cho biểu đồ (pure TypeScript).
 * Giúp file .svelte chỉ làm nhiệm vụ render SVG, không chứa logic tính scale/path.
 */

import type { BreakEvenChartPoint, PriceChartPoint } from './types';

export interface ChartDimensions {
	width: number;
	height: number;
	padTop: number;
	padRight: number;
	padBottom: number;
	padLeft: number;
}

export interface BreakEvenChartLayout {
	dimensions: ChartDimensions;
	revenuePath: string;
	costPath: string;
	profitPath: string;
	zeroLineY: number;
	xTicks: { value: number; pos: number }[];
	yTicks: { value: number; pos: number }[];
	breakEvenMarker: { x: number; y: number; value: number; revenueAtBE: number } | null;
	currentMarker: { x: number; yRev: number; yCost: number; quantity: number };
	toX: (val: number) => number;
	toY: (val: number) => number;
}

function buildPolylinePath(coords: { x: number; y: number }[]): string {
	if (coords.length === 0) return '';
	return coords
		.map((pt, i) => `${i === 0 ? 'M' : 'L'} ${pt.x.toFixed(2)} ${pt.y.toFixed(2)}`)
		.join(' ');
}

export function computeBreakEvenChartLayout(
	series: BreakEvenChartPoint[],
	currentQuantity: number,
	breakEvenQuantity: number | null,
	price: number,
	dimensions: ChartDimensions = {
		width: 680,
		height: 320,
		padTop: 22,
		padRight: 24,
		padBottom: 42,
		padLeft: 68
	}
): BreakEvenChartLayout {
	const plotW = dimensions.width - dimensions.padLeft - dimensions.padRight;
	const plotH = dimensions.height - dimensions.padTop - dimensions.padBottom;

	const maxX = Math.max(1, ...series.map((p) => p.x));
	const allY = series.flatMap((p) => [p.revenue, p.cost, p.profit, 0]);
	const rawMinY = Math.min(...allY);
	const rawMaxY = Math.max(...allY);
	const spanY = Math.max(1, rawMaxY - rawMinY);
	const minY = rawMinY - spanY * 0.08;
	const maxY = rawMaxY + spanY * 0.08;

	const toX = (val: number) => dimensions.padLeft + (val / maxX) * plotW;
	const toY = (val: number) =>
		dimensions.padTop + plotH - ((val - minY) / (maxY - minY)) * plotH;

	const revenuePath = buildPolylinePath(series.map((p) => ({ x: toX(p.x), y: toY(p.revenue) })));
	const costPath = buildPolylinePath(series.map((p) => ({ x: toX(p.x), y: toY(p.cost) })));
	const profitPath = buildPolylinePath(series.map((p) => ({ x: toX(p.x), y: toY(p.profit) })));

	const xTicks = Array.from({ length: 5 }, (_, i) => {
		const value = (maxX * i) / 4;
		return { value, pos: toX(value) };
	});

	const yTicks = Array.from({ length: 5 }, (_, i) => {
		const value = minY + ((maxY - minY) * i) / 4;
		return { value, pos: toY(value) };
	});

	const breakEvenMarker =
		breakEvenQuantity !== null && breakEvenQuantity >= 0 && breakEvenQuantity <= maxX
			? {
					x: toX(breakEvenQuantity),
					y: toY(breakEvenQuantity * price),
					value: breakEvenQuantity,
					revenueAtBE: breakEvenQuantity * price
				}
			: null;

	// Tìm điểm gần nhất với currentQuantity để đánh dấu
	const closest = series.reduce(
		(best, curr) =>
			Math.abs(curr.x - currentQuantity) < Math.abs(best.x - currentQuantity) ? curr : best,
		series[0] ?? { x: 0, revenue: 0, cost: 0, profit: 0 }
	);

	return {
		dimensions,
		revenuePath,
		costPath,
		profitPath,
		zeroLineY: toY(0),
		xTicks,
		yTicks,
		breakEvenMarker,
		currentMarker: {
			x: toX(currentQuantity),
			yRev: toY(closest.revenue),
			yCost: toY(closest.cost),
			quantity: currentQuantity
		},
		toX,
		toY
	};
}

export interface PriceChartLayout {
	dimensions: ChartDimensions;
	profitPath: string;
	profitAreaPath: string;
	demandPath: string;
	zeroLineY: number;
	xTicks: { value: number; pos: number }[];
	yTicks: { value: number; pos: number }[];
	currentPriceX: number;
	optimalMarker: { x: number; y: number; price: number; profit: number } | null;
	rootMarkers: { x: number; y: number; price: number }[];
	sampleDots: { x: number; y: number; price: number; qty: number }[];
}

export function computePriceChartLayout(
	series: PriceChartPoint[],
	currentPrice: number,
	optimalPrice: number | null,
	maxProfit: number | null,
	roots: number[],
	demandSamples: { x: number; y: number }[],
	dimensions: ChartDimensions = {
		width: 680,
		height: 300,
		padTop: 22,
		padRight: 24,
		padBottom: 42,
		padLeft: 68
	}
): PriceChartLayout {
	const plotW = dimensions.width - dimensions.padLeft - dimensions.padRight;
	const plotH = dimensions.height - dimensions.padTop - dimensions.padBottom;

	const minP = series[0]?.price ?? 0;
	const maxP = Math.max(minP + 1, series.at(-1)?.price ?? 1);

	const profits = [...series.map((p) => p.profit), 0];
	const rawMinY = Math.min(...profits);
	const rawMaxY = Math.max(...profits);
	const spanY = Math.max(1, rawMaxY - rawMinY);
	const minY = rawMinY - spanY * 0.1;
	const maxY = rawMaxY + spanY * 0.12;

	const maxQty = Math.max(1, ...series.map((p) => p.quantity), ...demandSamples.map((s) => s.y));

	const toX = (p: number) => dimensions.padLeft + ((p - minP) / (maxP - minP)) * plotW;
	const toY = (val: number) =>
		dimensions.padTop + plotH - ((val - minY) / (maxY - minY)) * plotH;
	const toQtyY = (q: number) => dimensions.padTop + plotH - (q / (maxQty * 1.1)) * plotH;

	const profitCoords = series.map((p) => ({ x: toX(p.price), y: toY(p.profit) }));
	const profitPath = buildPolylinePath(profitCoords);
	const zeroLineY = toY(0);

	const profitAreaPath =
		profitCoords.length > 1
			? `${profitPath} L ${profitCoords.at(-1)!.x.toFixed(2)} ${zeroLineY.toFixed(2)} L ${profitCoords[0].x.toFixed(2)} ${zeroLineY.toFixed(2)} Z`
			: '';

	const demandPath = buildPolylinePath(
		series.map((p) => ({ x: toX(p.price), y: toQtyY(p.quantity) }))
	);

	const xTicks = Array.from({ length: 5 }, (_, i) => {
		const value = minP + ((maxP - minP) * i) / 4;
		return { value, pos: toX(value) };
	});

	const yTicks = Array.from({ length: 5 }, (_, i) => {
		const value = minY + ((maxY - minY) * i) / 4;
		return { value, pos: toY(value) };
	});

	const optimalMarker =
		optimalPrice !== null && maxProfit !== null
			? {
					x: toX(optimalPrice),
					y: toY(maxProfit),
					price: optimalPrice,
					profit: maxProfit
				}
			: null;

	const rootMarkers = roots
		.filter((r) => r >= minP && r <= maxP)
		.map((r) => ({ x: toX(r), y: zeroLineY, price: r }));

	const sampleDots = demandSamples
		.filter((s) => s.x >= minP && s.x <= maxP)
		.map((s) => ({ x: toX(s.x), y: toQtyY(s.y), price: s.x, qty: s.y }));

	return {
		dimensions,
		profitPath,
		profitAreaPath,
		demandPath,
		zeroLineY,
		xTicks,
		yTicks,
		currentPriceX: toX(Math.max(minP, Math.min(maxP, currentPrice))),
		optimalMarker,
		rootMarkers,
		sampleDots
	};
}
