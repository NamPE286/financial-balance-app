/**
 * Cấu hình Chart.js cho trang Báo cáo tài chính (pure TypeScript, chỉ nhận số liệu đã tính sẵn).
 * Mỗi biểu đồ trả lời đúng một câu hỏi kinh doanh và chỉ ra phương pháp tính đã dùng để có câu trả lời.
 */
import type { ChartConfiguration, TooltipItem } from 'chart.js';
import {
	formatCompactVND,
	formatQuantity,
	formatVND,
	type FinancialAnalysisResult,
	type MethodComparison,
	type ProductEvaluation,
	type SensitivityItem,
	type SplineFunctionSummary
} from '#lib/finance';
import type { ErrorPropagationTerm, ImportBatchLike, Point2D } from './types.js';
import { alpha, type ChartTheme } from './chart-theme.js';

type XY = { x: number; y: number };

function axisStyle(t: ChartTheme) {
	return {
		grid: { color: t.grid, drawTicks: false },
		border: { display: false },
		ticks: { color: t.muted, padding: 6 }
	};
}

function legendStyle(t: ChartTheme) {
	return {
		position: 'top' as const,
		align: 'end' as const,
		labels: { color: t.text, padding: 14 }
	};
}

function tooltipStyle(t: ChartTheme) {
	return {
		backgroundColor: t.dark ? '#0b1320' : '#0f1824',
		titleColor: '#ffffff',
		bodyColor: '#e2e8f0',
		borderColor: alpha(t.slate, 0.3),
		borderWidth: 1
	};
}

/** Giá trị hàm spline tại x từ hệ số từng đoạn (kẹp ngoài miền mốc) */
export function evaluateSpline(s: SplineFunctionSummary, x: number): number {
	const seg =
		s.segments.find((g) => x >= g.x0 && x <= g.x1) ??
		(x < s.domain[0] ? s.segments[0] : s.segments[s.segments.length - 1]);
	const dx = Math.max(seg.x0, Math.min(seg.x1, x)) - seg.x0;
	return seg.a + seg.b * dx + seg.c * dx * dx + seg.d * dx * dx * dx;
}

/* ------------------------------------------------------------------ */
/* 1. Điểm hòa vốn theo sản lượng: R(x), C(x), P(x)                   */
/* ------------------------------------------------------------------ */
export function breakEvenChart(a: FinancialAnalysisResult, t: ChartTheme): ChartConfiguration<'line'> {
	const series = a.quantitySeries;
	const be = a.quantityBreakEven.breakEvenQuantity;
	const vlines = [];
	if (be !== null) {
		vlines.push({ x: be, label: `Hòa vốn: ${formatQuantity(Math.ceil(be))} sp`, color: t.amber });
	}
	vlines.push({
		x: a.effectiveQuantity,
		label: `Dự kiến bán: ${formatQuantity(Math.round(a.effectiveQuantity))} sp`,
		color: t.blue
	});

	return {
		type: 'line',
		data: {
			datasets: [
				{
					label: 'Doanh thu',
					data: series.map((p) => ({ x: p.x, y: p.revenue })),
					borderColor: t.blue,
					backgroundColor: t.blue,
					borderWidth: 2.5,
					pointRadius: 0,
					tension: 0.25
				},
				{
					label: 'Tổng chi phí',
					data: series.map((p) => ({ x: p.x, y: p.cost })),
					borderColor: t.orange,
					backgroundColor: t.orange,
					borderWidth: 2.5,
					pointRadius: 0,
					tension: 0.25
				},
				{
					label: 'Lợi nhuận',
					data: series.map((p) => ({ x: p.x, y: p.profit })),
					borderColor: t.green,
					backgroundColor: t.green,
					borderWidth: 1.5,
					borderDash: [4, 3],
					pointRadius: 0,
					tension: 0.25,
					fill: { target: 'origin', above: alpha(t.green, 0.14), below: alpha(t.red, 0.14) }
				}
			]
		},
		options: {
			interaction: { mode: 'index', intersect: false },
			scales: {
				x: {
					type: 'linear',
					...axisStyle(t),
					title: { display: true, text: 'Sản lượng bán trong tháng (sản phẩm)', color: t.muted },
					ticks: { ...axisStyle(t).ticks, callback: (v) => formatQuantity(Number(v)) }
				},
				y: {
					...axisStyle(t),
					ticks: { ...axisStyle(t).ticks, callback: (v) => formatCompactVND(Number(v)) }
				}
			},
			plugins: {
				legend: legendStyle(t),
				tooltip: {
					...tooltipStyle(t),
					callbacks: {
						title: (items) => `Bán ${formatQuantity(Math.round(items[0].parsed.x ?? 0))} sp`,
						label: (item: TooltipItem<'line'>) =>
							` ${item.dataset.label}: ${formatVND(item.parsed.y ?? 0)}`
					}
				},
				markers: { vlines, zeroLine: alpha(t.text, 0.35) }
			}
		}
	};
}

/* ------------------------------------------------------------------ */
/* 2. Lợi nhuận theo giá bán P(p) & sức mua D(p)                      */
/* ------------------------------------------------------------------ */
export function priceProfitChart(
	a: FinancialAnalysisResult,
	currentPrice: number,
	surveyKnots: Point2D[],
	t: ChartTheme
): ChartConfiguration<'line'> {
	const pb = a.priceBreakEven;
	const vlines = [{ x: currentPrice, label: `Giá hiện tại: ${formatCompactVND(currentPrice)}`, color: t.blue }];
	if (pb.optimalPrice !== null) {
		vlines.push({
			x: pb.optimalPrice,
			label: `Giá tốt nhất: ${formatCompactVND(pb.optimalPrice)}`,
			color: t.green
		});
	}
	const prices = a.priceSeries.map((p) => p.price);
	const xMin = Math.min(...prices);
	const xMax = Math.max(...prices);
	const crossesZero = a.priceSeries.some((p) => p.profit < 0);
	// Chỉ tô khoảng giá có lãi khi nó hẹp hơn toàn miền (có giá gây lỗ trong miền khảo sát)
	const bands = pb.profitableRange && crossesZero
		? [
				{
					from: pb.profitableRange[0],
					to: pb.profitableRange[1],
					color: alpha(t.green, 0.07),
					label: 'Khoảng giá có lãi',
					labelColor: t.green
				}
			]
		: [];

	const knots = surveyKnots
		.filter((k) => k.x > 0 && k.y > 0)
		.map((k) => ({ x: k.x, y: k.y }))
		.sort((p, q) => p.x - q.x);

	return {
		type: 'line',
		data: {
			datasets: [
				{
					label: 'Lợi nhuận toàn cửa hàng',
					data: a.priceSeries.map((p) => ({ x: p.price, y: p.profit })),
					borderColor: t.green,
					backgroundColor: t.green,
					borderWidth: 2.5,
					pointRadius: 0,
					tension: 0.2,
					yAxisID: 'y',
					fill: crossesZero
						? { target: 'origin', above: alpha(t.green, 0.12), below: alpha(t.red, 0.12) }
						: false
				},
				{
					label: 'Sức mua ước tính (sp/tháng)',
					data: a.priceSeries.map((p) => ({ x: p.price, y: p.quantity })),
					borderColor: t.violet,
					backgroundColor: t.violet,
					borderWidth: 1.75,
					borderDash: [5, 4],
					pointRadius: 0,
					tension: 0.2,
					yAxisID: 'y1'
				},
				{
					label: 'Số liệu khảo sát',
					data: knots,
					borderColor: t.violet,
					backgroundColor: t.card,
					borderWidth: 2,
					pointRadius: 4.5,
					pointHoverRadius: 6,
					showLine: false,
					yAxisID: 'y1'
				},
				{
					label: 'Giá hòa vốn',
					data: pb.roots.map((r) => ({ x: r, y: 0 })),
					borderColor: t.card,
					backgroundColor: t.amber,
					borderWidth: 2,
					pointRadius: 6,
					pointStyle: 'rectRot',
					showLine: false,
					yAxisID: 'y'
				}
			]
		},
		options: {
			interaction: { mode: 'nearest', axis: 'x', intersect: false },
			scales: {
				x: {
					type: 'linear',
					min: xMin,
					max: xMax,
					...axisStyle(t),
					title: { display: true, text: 'Giá bán sản phẩm đang phân tích (₫)', color: t.muted },
					ticks: { ...axisStyle(t).ticks, callback: (v) => formatCompactVND(Number(v)) }
				},
				y: {
					...axisStyle(t),
					title: { display: true, text: 'Lợi nhuận / tháng', color: t.muted },
					ticks: { ...axisStyle(t).ticks, callback: (v) => formatCompactVND(Number(v)) }
				},
				y1: {
					position: 'right',
					...axisStyle(t),
					grid: { display: false },
					title: { display: true, text: 'Sản phẩm / tháng', color: t.violet },
					ticks: { ...axisStyle(t).ticks, color: t.violet, callback: (v) => formatQuantity(Number(v)) }
				}
			},
			plugins: {
				legend: legendStyle(t),
				tooltip: {
					...tooltipStyle(t),
					callbacks: {
						title: (items) => `Giá bán ${formatVND(items[0].parsed.x ?? 0)}`,
						label: (item: TooltipItem<'line'>) =>
							item.dataset.yAxisID === 'y1'
								? ` ${item.dataset.label}: ${formatQuantity(Math.round(item.parsed.y ?? 0))} sp`
								: ` ${item.dataset.label}: ${formatVND(item.parsed.y ?? 0)}`
					}
				},
				markers: { vlines, bands, zeroLine: alpha(t.text, 0.35) }
			}
		}
	};
}

/* ------------------------------------------------------------------ */
/* 3. Cơ cấu chi phí A–D                                               */
/* ------------------------------------------------------------------ */
export function costStructureChart(a: FinancialAnalysisResult, t: ChartTheme): ChartConfiguration<'doughnut'> {
	const rows = [
		{ label: 'Nhập hàng & giá vốn', value: a.costs.groupA, color: t.blue },
		{ label: 'Vận chuyển & lưu kho', value: a.costs.groupB, color: t.amber },
		{ label: 'Vận hành điểm bán', value: a.costs.groupC, color: t.orange },
		{ label: 'Quản lý & rủi ro', value: a.costs.groupD, color: t.violet }
	];
	const total = Math.max(1, rows.reduce((s, r) => s + r.value, 0));
	return {
		type: 'doughnut',
		data: {
			labels: rows.map((r) => r.label),
			datasets: [
				{
					data: rows.map((r) => Math.max(0, r.value)),
					backgroundColor: rows.map((r) => r.color),
					borderColor: t.card,
					borderWidth: 3,
					hoverOffset: 6
				}
			]
		},
		options: {
			cutout: '66%',
			plugins: {
				legend: {
					position: 'bottom',
					labels: {
						color: t.text,
						padding: 12,
						generateLabels: (chart) =>
							rows.map((r, i) => ({
								text: `${r.label} · ${((r.value / total) * 100).toFixed(1)}%`,
								fillStyle: r.color,
								strokeStyle: r.color,
								fontColor: t.text,
								pointStyle: 'circle',
								hidden: !chart.getDataVisibility(i),
								index: i
							}))
					}
				},
				tooltip: {
					...tooltipStyle(t),
					callbacks: {
						label: (item) =>
							` ${item.label}: ${formatVND(Number(item.raw))} (${((Number(item.raw) / total) * 100).toFixed(1)}%)`
					}
				}
			}
		}
	};
}

/* ------------------------------------------------------------------ */
/* 4. Lợi nhuận đóng góp theo sản phẩm                                 */
/* ------------------------------------------------------------------ */
export function contributionChart(products: ProductEvaluation[], t: ChartTheme): ChartConfiguration<'bar'> {
	const rows = products
		.filter((p) => p.active)
		.slice()
		.sort((p, q) => q.netContribution - p.netContribution);
	return {
		type: 'bar',
		data: {
			labels: rows.map((p) => p.name),
			datasets: [
				{
					label: 'Lãi đóng góp / tháng',
					data: rows.map((p) => p.netContribution),
					backgroundColor: rows.map((p) => alpha(p.netContribution >= 0 ? t.green : t.red, 0.85)),
					borderRadius: 4,
					barThickness: 18
				}
			]
		},
		options: {
			indexAxis: 'y',
			scales: {
				x: { ...axisStyle(t), ticks: { ...axisStyle(t).ticks, callback: (v) => formatCompactVND(Number(v)) } },
				y: { ...axisStyle(t), grid: { display: false }, ticks: { ...axisStyle(t).ticks, color: t.text } }
			},
			plugins: {
				legend: { display: false },
				tooltip: {
					...tooltipStyle(t),
					callbacks: {
						label: (item) => {
							const p = rows[item.dataIndex];
							return [
								` Lãi đóng góp: ${formatVND(p.netContribution)}`,
								` Doanh thu: ${formatVND(p.revenue)} (${p.revenueSharePercent.toFixed(1)}%)`,
								` Hòa vốn khi bán: ${p.breakEvenQuantity !== null ? `${formatQuantity(Math.ceil(p.breakEvenQuantity))} sp` : '—'}`
							];
						}
					}
				},
				markers: { vlines: [{ x: 0, color: alpha(t.text, 0.4), dash: [] }] }
			}
		}
	};
}

/* ------------------------------------------------------------------ */
/* 5. Độ nhạy lợi nhuận (biểu đồ lốc xoáy / tornado)                   */
/* ------------------------------------------------------------------ */
export function sensitivityChart(
	items: SensitivityItem[],
	baseProfit: number,
	t: ChartTheme
): ChartConfiguration<'bar'> {
	const rows = items.slice().sort((p, q) => q.swing - p.swing);
	return {
		type: 'bar',
		data: {
			labels: rows.map((r) => r.label),
			datasets: [
				{
					label: 'Khi giảm 10%',
					data: rows.map((r) => [baseProfit, r.profitAtMinus10] as [number, number]),
					backgroundColor: alpha(t.orange, 0.85),
					borderRadius: 3,
					borderSkipped: false,
					barThickness: 16
				},
				{
					label: 'Khi tăng 10%',
					data: rows.map((r) => [baseProfit, r.profitAtPlus10] as [number, number]),
					backgroundColor: alpha(t.blue, 0.85),
					borderRadius: 3,
					borderSkipped: false,
					barThickness: 16
				}
			]
		},
		options: {
			indexAxis: 'y',
			scales: {
				x: { ...axisStyle(t), ticks: { ...axisStyle(t).ticks, callback: (v) => formatCompactVND(Number(v)) } },
				y: {
					...axisStyle(t),
					stacked: true,
					grid: { display: false },
					ticks: { ...axisStyle(t).ticks, color: t.text }
				}
			},
			plugins: {
				legend: legendStyle(t),
				tooltip: {
					...tooltipStyle(t),
					callbacks: {
						label: (item) => {
							const raw = item.raw as [number, number];
							const diff = raw[1] - baseProfit;
							return ` ${item.dataset.label}: lợi nhuận ${formatVND(raw[1])} (${diff >= 0 ? '+' : ''}${formatCompactVND(diff)})`;
						}
					}
				},
				markers: {
					vlines: [{ x: baseProfit, label: 'Lợi nhuận hiện tại', color: t.slate, dash: [] }]
				}
			}
		}
	};
}

/* ------------------------------------------------------------------ */
/* 6. Hàng sẵn có vs nhu cầu bán theo sản phẩm                         */
/* ------------------------------------------------------------------ */
export function inventoryChart(products: ProductEvaluation[], t: ChartTheme): ChartConfiguration<'bar'> {
	const rows = products.filter((p) => p.active);
	return {
		type: 'bar',
		data: {
			labels: rows.map((p) => p.name),
			datasets: [
				{
					label: 'Hàng sẵn có',
					data: rows.map((p) => p.inventory.availableStock),
					backgroundColor: alpha(t.blue, 0.85),
					borderRadius: 4,
					maxBarThickness: 28
				},
				{
					label: 'Nhu cầu bán dự kiến',
					data: rows.map((p) => Math.round(p.effectiveQuantity)),
					backgroundColor: rows.map((p) =>
						alpha(p.inventory.shortageQuantity > 0 ? t.red : t.amber, 0.85)
					),
					borderRadius: 4,
					maxBarThickness: 28
				}
			]
		},
		options: {
			interaction: { mode: 'index', intersect: false },
			scales: {
				x: {
					...axisStyle(t),
					grid: { display: false },
					ticks: { ...axisStyle(t).ticks, color: t.text, autoSkip: false, maxRotation: 0, callback(v) {
						const label = String(this.getLabelForValue(Number(v)));
						return label.length > 18 ? `${label.slice(0, 17)}…` : label;
					} }
				},
				y: { ...axisStyle(t), ticks: { ...axisStyle(t).ticks, callback: (v) => formatQuantity(Number(v)) } }
			},
			plugins: {
				legend: legendStyle(t),
				tooltip: {
					...tooltipStyle(t),
					callbacks: {
						label: (item) => ` ${item.dataset.label}: ${formatQuantity(Number(item.raw))} sp`,
						afterBody: (items) => {
							const p = rows[items[0].dataIndex];
							return p.inventory.shortageQuantity > 0
								? `Thiếu ${formatQuantity(Math.ceil(p.inventory.shortageQuantity))} sp`
								: `Dư cuối kỳ ${formatQuantity(Math.round(p.inventory.projectedEndingStock))} sp`;
						}
					}
				}
			}
		}
	};
}

/* ------------------------------------------------------------------ */
/* 7. Đường nội suy Spline qua số liệu rời rạc (so với nối thẳng)      */
/* ------------------------------------------------------------------ */
export function splineChart(
	opts: {
		summary: SplineFunctionSummary;
		knots: Point2D[];
		marker: XY | null;
		markerLabel?: string;
		curveLabel: string;
		xTitle: string;
		yTitle: string;
		formatX: (v: number) => string;
		formatY: (v: number) => string;
		color: 'violet' | 'orange';
	},
	t: ChartTheme
): ChartConfiguration<'line'> {
	const color = t[opts.color];
	const [x0, x1] = opts.summary.domain;
	const steps = 120;
	const curve: XY[] = [];
	for (let i = 0; i <= steps; i++) {
		const x = x0 + ((x1 - x0) * i) / steps;
		curve.push({ x, y: evaluateSpline(opts.summary, x) });
	}
	const knots = opts.knots
		.filter((k) => k.x > 0 && k.y > 0)
		.map((k) => ({ x: k.x, y: k.y }))
		.sort((p, q) => p.x - q.x);

	const datasets: ChartConfiguration<'line'>['data']['datasets'] = [
		{
			label: opts.curveLabel,
			data: curve,
			borderColor: color,
			backgroundColor: alpha(color, 0.08),
			borderWidth: 2.5,
			pointRadius: 0,
			fill: 'origin'
		},
		{
			label: 'Nối thẳng',
			data: knots,
			borderColor: alpha(t.slate, 0.6),
			backgroundColor: 'transparent',
			borderWidth: 1.25,
			borderDash: [3, 3],
			pointRadius: 0,
			tension: 0
		},
		{
			label: 'Số liệu đã nhập',
			data: knots,
			borderColor: t.text,
			backgroundColor: t.card,
			borderWidth: 2,
			pointRadius: 5,
			pointHoverRadius: 6,
			showLine: false
		}
	];
	if (opts.marker) {
		datasets.push({
			label: opts.markerLabel ?? 'Hiện tại',
			data: [opts.marker],
			borderColor: t.card,
			backgroundColor: t.blue,
			borderWidth: 2,
			pointRadius: 7,
			pointStyle: 'circle',
			showLine: false
		});
	}

	return {
		type: 'line',
		data: { datasets },
		options: {
			interaction: { mode: 'nearest', intersect: false },
			scales: {
				x: {
					type: 'linear',
					min: x0,
					max: x1,
					...axisStyle(t),
					title: { display: true, text: opts.xTitle, color: t.muted },
					ticks: { ...axisStyle(t).ticks, callback: (v) => opts.formatX(Number(v)) }
				},
				y: {
					...axisStyle(t),
					title: { display: true, text: opts.yTitle, color: t.muted },
					ticks: { ...axisStyle(t).ticks, callback: (v) => opts.formatY(Number(v)) }
				}
			},
			plugins: {
				legend: { ...legendStyle(t), align: 'start' },
				tooltip: {
					...tooltipStyle(t),
					callbacks: {
						title: (items) => opts.formatX(items[0].parsed.x ?? 0),
						label: (item: TooltipItem<'line'>) => ` ${item.dataset.label}: ${opts.formatY(item.parsed.y ?? 0)}`
					}
				}
			}
		}
	};
}

/* ------------------------------------------------------------------ */
/* 8. Xu hướng đơn giá nhập (Bình phương tối thiểu)                    */
/* ------------------------------------------------------------------ */
export function importTrendChart(
	batches: ImportBatchLike[],
	slope: number | null,
	predictedNext: number | null,
	t: ChartTheme
): ChartConfiguration<'line'> {
	const points = batches
		.map((b, idx) => ({ x: idx + 1, y: b.unitCost }))
		.filter((p) => p.y > 0);
	const n = points.length;
	const datasets: ChartConfiguration<'line'>['data']['datasets'] = [
		{
			label: 'Đơn giá các lô đã nhập',
			data: points,
			borderColor: alpha(t.slate, 0.5),
			backgroundColor: t.orange,
			borderWidth: 1,
			pointRadius: 4.5,
			pointHoverRadius: 6,
			tension: 0
		}
	];
	if (slope !== null && predictedNext !== null && n >= 2) {
		const at = (i: number) => predictedNext + slope * (i - (n + 1));
		datasets.push(
			{
				label: 'Đường xu hướng',
				data: [
					{ x: 1, y: at(1) },
					{ x: n + 1, y: at(n + 1) }
				],
				borderColor: t.blue,
				backgroundColor: t.blue,
				borderWidth: 2,
				borderDash: [6, 4],
				pointRadius: 0
			},
			{
				label: 'Dự báo lô tiếp theo',
				data: [{ x: n + 1, y: predictedNext }],
				borderColor: t.blue,
				backgroundColor: t.card,
				borderWidth: 2.5,
				pointRadius: 7,
				showLine: false
			}
		);
	}
	return {
		type: 'line',
		data: { datasets },
		options: {
			interaction: { mode: 'nearest', intersect: false },
			scales: {
				x: {
					type: 'linear',
					min: 0,
					max: n + 2,
					...axisStyle(t),
					title: { display: true, text: 'Lô nhập', color: t.muted },
					ticks: {
						...axisStyle(t).ticks,
						stepSize: 1,
						callback: (v) => {
							const i = Number(v);
							return i >= 1 && i <= n + 1 && Number.isInteger(i) ? `#${i}` : '';
						}
					}
				},
				y: { ...axisStyle(t), ticks: { ...axisStyle(t).ticks, callback: (v) => formatCompactVND(Number(v)) } }
			},
			plugins: {
				legend: { ...legendStyle(t), align: 'start' },
				tooltip: {
					...tooltipStyle(t),
					callbacks: {
						title: (items) => `Lô #${items[0].parsed.x}`,
						label: (item: TooltipItem<'line'>) => ` ${item.dataset.label}: ${formatVND(item.parsed.y ?? 0)}`
					}
				}
			}
		}
	};
}

/* ------------------------------------------------------------------ */
/* 9. Tốc độ hội tụ: Chia đôi vs Dây cung vs Newton                    */
/* ------------------------------------------------------------------ */
export function convergenceChart(c: MethodComparison, t: ChartTheme): ChartConfiguration<'line'> {
	const floor = 1e-10;
	const methods = [
		{ label: 'Chia đôi', res: c.bisection, color: t.orange },
		{ label: 'Dây cung', res: c.secant, color: t.violet },
		{ label: 'Newton', res: c.newton, color: t.blue }
	];
	return {
		type: 'line',
		data: {
			datasets: methods.map((m) => ({
				label: `${m.label} (${m.res.iterations} bước)`,
				data: m.res.history.map((s) => ({ x: s.iteration, y: Math.max(floor, Math.abs(s.error)) })),
				borderColor: m.color,
				backgroundColor: m.color,
				borderWidth: 2.25,
				pointRadius: 3,
				pointHoverRadius: 5,
				tension: 0
			}))
		},
		options: {
			interaction: { mode: 'nearest', intersect: false },
			scales: {
				x: {
					type: 'linear',
					min: 0,
					...axisStyle(t),
					title: { display: true, text: 'Bước lặp', color: t.muted },
					ticks: { ...axisStyle(t).ticks, stepSize: 1, precision: 0 }
				},
				y: {
					type: 'logarithmic',
					...axisStyle(t),
					title: { display: true, text: 'Sai số (thang log)', color: t.muted },
					ticks: {
						...axisStyle(t).ticks,
						callback: (v) => {
							const n = Number(v);
							const e = Math.log10(n);
							return Math.abs(e - Math.round(e)) < 1e-9 ? `1e${Math.round(e)}` : '';
						}
					}
				}
			},
			plugins: {
				legend: legendStyle(t),
				tooltip: {
					...tooltipStyle(t),
					callbacks: {
						title: (items) => `Bước ${items[0].parsed.x}`,
						label: (item: TooltipItem<'line'>) =>
							` ${item.dataset.label?.split(' (')[0]}: sai số ${(item.parsed.y ?? 0).toExponential(2)}`
					}
				}
			}
		}
	};
}

/* ------------------------------------------------------------------ */
/* 10. Phân rã sai số truyền lan                                       */
/* ------------------------------------------------------------------ */
export function errorPropagationChart(terms: ErrorPropagationTerm[], t: ChartTheme): ChartConfiguration<'bar'> {
	const rows = terms.slice().sort((p, q) => q.contribution - p.contribution);
	return {
		type: 'bar',
		data: {
			labels: rows.map((r) => r.label.split(' (')[0]),
			datasets: [
				{
					label: 'Ảnh hưởng tới lợi nhuận (±)',
					data: rows.map((r) => r.contribution),
					backgroundColor: rows.map((_, i) => alpha(t.violet, Math.max(0.35, 0.9 - i * 0.12))),
					borderRadius: 4,
					barThickness: 16
				}
			]
		},
		options: {
			indexAxis: 'y',
			scales: {
				x: { ...axisStyle(t), ticks: { ...axisStyle(t).ticks, callback: (v) => `±${formatCompactVND(Number(v))}` } },
				y: { ...axisStyle(t), grid: { display: false }, ticks: { ...axisStyle(t).ticks, color: t.text } }
			},
			plugins: {
				legend: { display: false },
				tooltip: {
					...tooltipStyle(t),
					callbacks: {
						label: (item) => {
							const r = rows[item.dataIndex];
							return ` ±${formatVND(r.contribution)} · chiếm ${r.sharePercent.toFixed(1)}% tổng sai số`;
						}
					}
				}
			}
		}
	};
}
