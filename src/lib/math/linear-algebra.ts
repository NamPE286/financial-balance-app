/**
 * Giải hệ phương trình tuyến tính A * x = b
 * Áp dụng phương pháp khử Gauss có chọn phần tử trụ theo cột (Partial Pivoting)
 * để giảm sai số làm tròn và tránh chia cho 0.
 */

export function solveLinearSystem(matrixA: number[][], vectorB: number[]): number[] {
	const n = matrixA.length;
	if (n === 0 || vectorB.length !== n) {
		throw new Error('Kích thước ma trận A và vector b không hợp lệ.');
	}

	// Tạo ma trận mở rộng [A | b] để không làm biến đổi dữ liệu gốc
	const aug: number[][] = matrixA.map((row, i) => {
		if (row.length !== n) {
			throw new Error('Ma trận A phải là ma trận vuông.');
		}
		return [...row, vectorB[i]];
	});

	// Quá trình thuận: Khử Gauss với chọn phần tử trụ cột
	for (let col = 0; col < n; col++) {
		let pivotRow = col;
		let maxAbs = Math.abs(aug[col][col]);

		for (let row = col + 1; row < n; row++) {
			const val = Math.abs(aug[row][col]);
			if (val > maxAbs) {
				maxAbs = val;
				pivotRow = row;
			}
		}

		if (maxAbs < 1e-12) {
			throw new Error('Ma trận suy biến hoặc gần suy biến, không thể giải duy nhất.');
		}

		if (pivotRow !== col) {
			const temp = aug[col];
			aug[col] = aug[pivotRow];
			aug[pivotRow] = temp;
		}

		const pivot = aug[col][col];
		for (let row = col + 1; row < n; row++) {
			const factor = aug[row][col] / pivot;
			aug[row][col] = 0;
			for (let k = col + 1; k <= n; k++) {
				aug[row][k] -= factor * aug[col][k];
			}
		}
	}

	// Quá trình nghịch: Thế ngược
	const solution = new Array<number>(n).fill(0);
	for (let i = n - 1; i >= 0; i--) {
		let sum = aug[i][n];
		for (let j = i + 1; j < n; j++) {
			sum -= aug[i][j] * solution[j];
		}
		solution[i] = sum / aug[i][i];
	}

	return solution;
}
