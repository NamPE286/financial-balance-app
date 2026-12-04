/**
 * Các hàm định dạng số liệu tài chính và toán học (pure TypeScript).
 */

const vndFormatter = new Intl.NumberFormat('vi-VN', {
	style: 'currency',
	currency: 'VND',
	maximumFractionDigits: 0
});

const numberFormatter = new Intl.NumberFormat('vi-VN', {
	maximumFractionDigits: 1
});

export function formatVND(value: number): string {
	if (!Number.isFinite(value)) return '—';
	return vndFormatter.format(Math.round(value));
}

export function formatCompactVND(value: number): string {
	if (!Number.isFinite(value)) return '—';
	const abs = Math.abs(value);
	const sign = value < 0 ? '-' : '';
	if (abs >= 1_000_000_000) {
		return `${sign}${(abs / 1_000_000_000).toFixed(2).replace(/\.?0+$/, '')} tỷ`;
	}
	if (abs >= 1_000_000) {
		return `${sign}${(abs / 1_000_000).toFixed(1).replace(/\.0$/, '')} tr`;
	}
	if (abs >= 1_000) {
		return `${sign}${(abs / 1_000).toFixed(0)}k`;
	}
	return `${sign}${Math.round(abs)} đ`;
}

export function formatQuantity(value: number | null): string {
	if (value === null || !Number.isFinite(value)) return '—';
	return numberFormatter.format(value);
}

export function formatPercent(value: number | null, digits = 1): string {
	if (value === null || !Number.isFinite(value)) return '—';
	return `${value.toFixed(digits)}%`;
}

export function formatScientific(value: number): string {
	if (!Number.isFinite(value)) return '—';
	if (value === 0) return '0';
	if (Math.abs(value) >= 1000 || Math.abs(value) < 0.001) {
		return value.toExponential(2);
	}
	return value.toFixed(4);
}
