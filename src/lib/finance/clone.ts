/**
 * Sao chép sâu an toàn với mọi đối tượng thuần và JS Proxy (bao gồm Svelte 5 $state Proxy),
 * tránh lỗi DataCloneError (DOMException) của structuredClone().
 */
export function clonePlain<T>(value: T): T {
	if (value === null || typeof value !== 'object') {
		return value;
	}
	if (Array.isArray(value)) {
		return value.map((item) => clonePlain(item)) as unknown as T;
	}
	const out: Record<string, unknown> = {};
	for (const [key, val] of Object.entries(value as Record<string, unknown>)) {
		out[key] = clonePlain(val);
	}
	return out as T;
}
