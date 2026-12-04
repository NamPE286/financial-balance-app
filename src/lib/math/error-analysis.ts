/**
 * Lý thuyết sai số & Sai số truyền lan (Error Propagation).
 * Cho hàm mục tiêu f(v_1, v_2, ..., v_k) và sai số đầu vào Δv_i:
 * - Sai số giới hạn (Worst-case): Δf_max = Σ |∂f/∂v_i| · Δv_i
 * - Sai số căn bậc hai tổng bình phương (RSS): Δf_rss = sqrt(Σ (∂f/∂v_i · Δv_i)²)
 */

import { numericalDerivative } from './calculus';
import type { ErrorPropagationResult, ErrorPropagationTerm } from './types';

export interface UncertainParameter {
	name: string;
	label: string;
	value: number;
	/** Sai số tuyệt đối Δv_i */
	delta: number;
}

export function propagateError(
	parameters: UncertainParameter[],
	evaluate: (values: Record<string, number>) => number
): ErrorPropagationResult {
	const baseValues: Record<string, number> = {};
	for (const param of parameters) {
		baseValues[param.name] = param.value;
	}

	const nominalValue = evaluate(baseValues);
	const rawTerms: Omit<ErrorPropagationTerm, 'sharePercent'>[] = [];

	let maxAbsoluteError = 0;
	let sumSq = 0;

	for (const param of parameters) {
		const partial = numericalDerivative(
			(v) => evaluate({ ...baseValues, [param.name]: v }),
			param.value
		);
		const contribution = Math.abs(partial * param.delta);
		maxAbsoluteError += contribution;
		sumSq += contribution * contribution;

		rawTerms.push({
			name: param.name,
			label: param.label,
			value: param.value,
			delta: param.delta,
			partialDerivative: partial,
			contribution
		});
	}

	const rssAbsoluteError = Math.sqrt(sumSq);
	const terms: ErrorPropagationTerm[] = rawTerms
		.map((t) => ({
			...t,
			sharePercent: maxAbsoluteError > 1e-12 ? (t.contribution / maxAbsoluteError) * 100 : 0
		}))
		.sort((a, b) => b.contribution - a.contribution);

	const relativeErrorPercent =
		Math.abs(nominalValue) > 1e-9 ? (maxAbsoluteError / Math.abs(nominalValue)) * 100 : 0;

	return {
		nominalValue,
		maxAbsoluteError,
		rssAbsoluteError,
		relativeErrorPercent,
		terms
	};
}
