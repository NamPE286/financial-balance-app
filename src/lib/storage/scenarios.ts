/**
 * Lưu trữ kịch bản hoàn toàn ở local (localStorage + xuất/nhập JSON).
 * Schema v3: hỗ trợ đa sản phẩm (kèm tồn kho & các lượt nhập hàng) + sổ quỹ chi phí.
 */

import { clonePlain, type FinancialScenarioInput } from '#lib/finance';

const STORAGE_KEY = 'financial-balance-scenarios:v3';

function normalizeScenario(data: unknown): FinancialScenarioInput | null {
	if (!data || typeof data !== 'object') return null;
	const candidate = data as Partial<FinancialScenarioInput>;
	if (!Array.isArray(candidate.products) || !Array.isArray(candidate.costItems)) {
		return null;
	}
	const cloned = clonePlain(candidate as FinancialScenarioInput);
	cloned.products = cloned.products.map((p) => ({
		...p,
		stockQuantity: typeof p.stockQuantity === 'number' ? p.stockQuantity : 0,
		importBatches: Array.isArray(p.importBatches) ? p.importBatches : []
	}));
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
		throw new Error(
			'File JSON không đúng định dạng kịch bản đa sản phẩm, tồn kho & sổ quỹ chi phí.'
		);
	}
	return parsed;
}
