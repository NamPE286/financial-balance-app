/**
 * Thiết lập Chart.js dùng chung cho trang Báo cáo:
 * - Đọc màu từ CSS variables (tự đổi theo giao diện sáng/tối)
 * - Plugin "markers": vẽ đường dọc có nhãn (điểm hòa vốn, giá hiện tại…), vùng tô (khoảng giá có lãi)
 *   và đường 0 đậm — giúp người xem đọc ngay ý nghĩa của đồ thị mà không cần chú thích dài.
 */
import { Chart, registerables, type ChartType, type Plugin } from 'chart.js';

export interface ChartTheme {
	dark: boolean;
	text: string;
	muted: string;
	grid: string;
	card: string;
	blue: string;
	orange: string;
	green: string;
	red: string;
	amber: string;
	violet: string;
	slate: string;
}

export interface VLineMarker {
	x: number;
	label?: string;
	color: string;
	dash?: number[];
}

export interface BandMarker {
	from: number;
	to: number;
	color: string;
	label?: string;
	labelColor?: string;
}

export interface MarkersOptions {
	vlines?: VLineMarker[];
	bands?: BandMarker[];
	/** Kẻ đậm đường y = 0 (ngưỡng lãi / lỗ) */
	zeroLine?: string;
}

declare module 'chart.js' {
	// eslint-disable-next-line @typescript-eslint/no-unused-vars
	interface PluginOptionsByType<TType extends ChartType> {
		markers?: MarkersOptions;
	}
}

function cssVar(name: string): string {
	return getComputedStyle(document.documentElement).getPropertyValue(name).trim();
}

export function readChartTheme(): ChartTheme {
	const dark = document.documentElement.classList.contains('dark');
	return {
		dark,
		text: cssVar('--foreground') || '#0f1824',
		muted: cssVar('--muted-foreground') || '#637381',
		grid: dark ? 'rgba(255,255,255,0.07)' : 'rgba(15,24,36,0.07)',
		card: cssVar('--card') || '#ffffff',
		blue: cssVar('--chart-3') || '#0088ff',
		orange: cssVar('--chart-2') || '#f97316',
		green: cssVar('--profit') || '#0db473',
		red: cssVar('--loss') || '#e53935',
		amber: cssVar('--chart-4') || '#f59e0b',
		violet: cssVar('--chart-5') || '#7c3aed',
		slate: dark ? '#94a3b8' : '#64748b'
	};
}

/** Thêm độ trong suốt cho màu hex (#rrggbb) */
export function alpha(color: string, a: number): string {
	const m = /^#([0-9a-f]{6})$/i.exec(color);
	if (!m) return color;
	const n = parseInt(m[1], 16);
	return `rgba(${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}, ${a})`;
}

function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
	ctx.beginPath();
	ctx.moveTo(x + r, y);
	ctx.arcTo(x + w, y, x + w, y + h, r);
	ctx.arcTo(x + w, y + h, x, y + h, r);
	ctx.arcTo(x, y + h, x, y, r);
	ctx.arcTo(x, y, x + w, y, r);
	ctx.closePath();
}

const markersPlugin: Plugin = {
	id: 'markers',
	beforeDatasetsDraw(chart, _args, opts: MarkersOptions) {
		const { ctx, chartArea: area, scales } = chart;
		const xs = scales.x;
		if (!area || !xs) return;
		ctx.save();

		for (const band of opts.bands ?? []) {
			const x0 = Math.max(area.left, Math.min(area.right, xs.getPixelForValue(band.from)));
			const x1 = Math.max(area.left, Math.min(area.right, xs.getPixelForValue(band.to)));
			if (x1 - x0 < 1) continue;
			ctx.fillStyle = band.color;
			ctx.fillRect(x0, area.top, x1 - x0, area.bottom - area.top);
			if (band.label) {
				ctx.font = '600 10px "Geist Variable", system-ui, sans-serif';
				ctx.fillStyle = band.labelColor ?? '#0f1824';
				ctx.textAlign = 'center';
				ctx.textBaseline = 'bottom';
				ctx.fillText(band.label, (x0 + x1) / 2, area.bottom - 6);
			}
		}

		const ys = scales.y;
		if (opts.zeroLine && ys) {
			const y0 = ys.getPixelForValue(0);
			if (y0 >= area.top && y0 <= area.bottom) {
				ctx.strokeStyle = opts.zeroLine;
				ctx.lineWidth = 1.25;
				ctx.beginPath();
				ctx.moveTo(area.left, y0);
				ctx.lineTo(area.right, y0);
				ctx.stroke();
			}
		}
		ctx.restore();
	},
	afterDatasetsDraw(chart, _args, opts: MarkersOptions) {
		const { ctx, chartArea: area, scales } = chart;
		const xs = scales.x;
		if (!area || !xs || !opts.vlines?.length) return;
		ctx.save();
		ctx.font = '600 10.5px "Geist Variable", system-ui, sans-serif';

		opts.vlines.forEach((line, i) => {
			const x = xs.getPixelForValue(line.x);
			if (!Number.isFinite(x) || x < area.left - 1 || x > area.right + 1) return;
			ctx.strokeStyle = line.color;
			ctx.lineWidth = 1.5;
			ctx.setLineDash(line.dash ?? [5, 4]);
			ctx.beginPath();
			ctx.moveTo(x, area.top);
			ctx.lineTo(x, area.bottom);
			ctx.stroke();
			ctx.setLineDash([]);

			if (!line.label) return;
			const padX = 6;
			const w = ctx.measureText(line.label).width + padX * 2;
			const h = 18;
			const y = area.top + 4 + i * (h + 4);
			// Nhãn nằm bên phải đường; nếu sát mép phải thì lật sang trái
			const left = x + 4 + w > area.right ? x - 4 - w : x + 4;
			ctx.fillStyle = line.color;
			roundRect(ctx, left, y, w, h, 4);
			ctx.fill();
			ctx.fillStyle = '#ffffff';
			ctx.textAlign = 'left';
			ctx.textBaseline = 'middle';
			ctx.fillText(line.label, left + padX, y + h / 2 + 0.5);
		});
		ctx.restore();
	}
};

let registered = false;

export function ensureChartSetup() {
	if (registered) return;
	Chart.register(...registerables, markersPlugin);
	Chart.defaults.font.family = '"Geist Variable", -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
	Chart.defaults.font.size = 11;
	Chart.defaults.maintainAspectRatio = false;
	Chart.defaults.plugins.legend.labels.usePointStyle = true;
	Chart.defaults.plugins.legend.labels.boxWidth = 8;
	Chart.defaults.plugins.legend.labels.boxHeight = 8;
	Chart.defaults.plugins.tooltip.padding = 10;
	Chart.defaults.plugins.tooltip.cornerRadius = 6;
	Chart.defaults.plugins.tooltip.boxPadding = 4;
	registered = true;
}
