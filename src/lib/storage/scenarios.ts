/**
 * Lưu trữ kịch bản hoàn toàn ở local (localStorage + xuất/nhập JSON).
 * Schema v4: hỗ trợ T/Q/S theo từng sản phẩm và tự động tính biên độ sai số.
 */

import { clonePlain, defaultProductAdjustments, type FinancialScenarioInput } from '#lib/finance';

const STORAGE_KEY = 'financial-balance-scenarios:v4';

function normalizeScenario(data: unknown): FinancialScenarioInput | null {
	if (!data || typeof data !== 'object') return null;
	const candidate = data as Partial<FinancialScenarioInput>;
	if (!Array.isArray(candidate.products) || !Array.isArray(candidate.costItems)) {
		return null;
	}
	const cloned = clonePlain(candidate as FinancialScenarioInput);
	cloned.products = cloned.products.map((raw) => {
		// Bỏ các trường cấu hình cũ (công tắc nội suy / chọn mô hình) — nay Spline luôn bật
		const {
			useTieredWholesale: _t,
			interpolationMethod: _m,
			demandMode: _d,
			demandModelType: _k,
			...p
		} = raw as typeof raw & Record<string, unknown>;
		return {
			...p,
			wholesaleTiers: Array.isArray(p.wholesaleTiers) ? p.wholesaleTiers : [],
			demandSamples: Array.isArray(p.demandSamples) ? p.demandSamples : [],
			stockQuantity: typeof p.stockQuantity === 'number' ? p.stockQuantity : 0,
			importBatches: Array.isArray(p.importBatches) ? p.importBatches : [],
			adjustments: p.adjustments
				? defaultProductAdjustments(p.adjustments)
				: defaultProductAdjustments()
		};
	});
	return cloned;
}

export function loadSavedScenarios(): FinancialScenarioInput[] {
	if (typeof window === 'undefined') return [];
	try {
		const raw = window.localStorage.getItem(STORAGE_KEY);
		if (!raw) return [];
		const parsed = JSON.parse(raw);
		if (!Array.isArray(parsed)) return [];
		return parsed
			.map((item) => normalizeScenario(item))
			.filter((s): s is FinancialScenarioInput => s !== null);
	} catch {
		return [];
	}
}

export function saveScenarioLocally(scenario: FinancialScenarioInput): FinancialScenarioInput[] {
	const existing = loadSavedScenarios();
	const copy = clonePlain(scenario);
	const idx = existing.findIndex((s) => s.id === copy.id);
	const next = idx >= 0 ? existing.map((s, i) => (i === idx ? copy : s)) : [copy, ...existing];

	if (typeof window !== 'undefined') {
		window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
	}
	return next;
}

export function deleteLocalScenario(id: string): FinancialScenarioInput[] {
	const next = loadSavedScenarios().filter((s) => s.id !== id);
	if (typeof window !== 'undefined') {
		window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
	}
	return next;
}

export function exportScenarioAsJson(scenario: FinancialScenarioInput): string {
	return JSON.stringify(clonePlain(scenario), null, 2);
}

export function parseScenarioFromJson(raw: string): FinancialScenarioInput {
	const parsed = normalizeScenario(JSON.parse(raw));
	if (!parsed) {
		throw new Error('File JSON không đúng định dạng kịch bản cân bằng tài chính.');
	}
	return parsed;
}
