/**
 * Lưu trữ kịch bản hoàn toàn ở local (localStorage + xuất/nhập JSON).
 * Sử dụng schema v2 hỗ trợ danh sách nhiều sản phẩm và sổ quỹ nhiều khoản chi phí.
 */

import { clonePlain, type FinancialScenarioInput } from '#lib/finance';

const STORAGE_KEY = 'financial-balance-scenarios:v2';

function isValidScenarioV2(data: unknown): data is FinancialScenarioInput {
	if (!data || typeof data !== 'object') return false;
	const candidate = data as Partial<FinancialScenarioInput>;
	return Array.isArray(candidate.products) && Array.isArray(candidate.costItems);
}

export function loadSavedScenarios(): FinancialScenarioInput[] {
	if (typeof window === 'undefined') return [];
	try {
		const raw = window.localStorage.getItem(STORAGE_KEY);
		if (!raw) return [];
		const parsed = JSON.parse(raw);
		return Array.isArray(parsed) ? parsed.filter(isValidScenarioV2) : [];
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
	const data = JSON.parse(raw) as unknown;
	if (!isValidScenarioV2(data)) {
		throw new Error(
			'File JSON không đúng định dạng kịch bản đa sản phẩm & sổ quỹ chi phí (v2).'
		);
	}
	return data;
}
