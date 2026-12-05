import { clonePlain } from './clone';
import type {
	AdjustmentFactorsInput,
	CostBasisType,
	CostGroupCode,
	CostLedgerItem,
	FinancialScenarioInput,
	ProductImportBatch,
	ProductItem
} from './types';

export function defaultProductAdjustments(
	overrides?: Partial<AdjustmentFactorsInput>
): AdjustmentFactorsInput {
	return {
		enabled: true,
		importCycleDays: 15,
		batchQuantity: 100,
		operationScale: 1.0,
		...overrides
	};
}

/**
 * Kịch bản trống mặc định khi mở ứng dụng để demo nhập liệu từ đầu
 * hoặc nạp nhanh 1 trong 3 bộ dữ liệu mẫu (Prefill).
 */
export function createBlankScenario(): FinancialScenarioInput {
	return {
		id: `demo-blank-${Date.now()}`,
		name: 'Kịch bản mới (Chưa có dữ liệu)',
		businessType: 'blank',
		description:
			'Bắt đầu với dữ liệu trống để tự nhập sản phẩm, tồn kho, lượt nhập hàng và phiếu chi — hoặc nạp nhanh dữ liệu mẫu (Prefill).',
		selectedProductId: '',
		products: [],
		costItems: [],
		solverTolerance: 1e-4
	};
}

/**
 * Bộ sinh chuỗi lượt nhập hàng tất định (deterministic) với biến động giá nhập thực tế
 * để minh họa hồi quy xu hướng giá vốn & tính tự động biên độ sai số CV cho từng sản phẩm.
 */
function generateImportBatches(params: {
	prefix: string;
	startIndex: number;
	count: number;
	baseQty: number;
	baseUnitCost: number;
	costDriftPerBatch: number;
	shippingPerBatch: number;
	supplierNote: string;
}): ProductImportBatch[] {
	const batches: ProductImportBatch[] = [];
	for (let i = 0; i < params.count; i++) {
		const seq = params.startIndex + i;
		// Rải đều trong 30 ngày của kỳ phân tích (2026-12-01 .. 2026-12-30)
		const day = Math.min(30, Math.max(1, Math.round(((i + 0.5) / params.count) * 29) + 1));
		const dayStr = String(day).padStart(2, '0');
		// Biến động nhỏ tất định theo chu kỳ sin/cos cho sát thực tế nhập kho
		const qtyWave = 1 + 0.14 * Math.sin(i * 1.3 + params.startIndex);
		const costWave = 1 + 0.025 * Math.cos(i * 1.7 + params.startIndex);
		const quantity = Math.max(2, Math.round(params.baseQty * qtyWave));
		const rawCost = (params.baseUnitCost + params.costDriftPerBatch * i) * costWave;
		const unitCost = Math.max(1000, Math.round(rawCost / 500) * 500);
		const shippingFee = Math.max(
			0,
			Math.round((params.shippingPerBatch * (0.9 + 0.2 * ((i % 3) / 2))) / 5000) * 5000
		);

		batches.push({
			id: `${params.prefix}-b-${seq}`,
			code: `PN${String(seq).padStart(3, '0')}`,
			date: `2026-12-${dayStr}`,
			quantity,
			unitCost,
			shippingFee,
			note: `${params.supplierNote} · Đợt ${i + 1}`
		});
	}
	return batches;
}

/**
 * Bộ sinh danh sách giao dịch Sổ quỹ (60-72 phiếu chi) gồm:
 * - Các khoản chi chính cố định & biến đổi (Nhóm A, B, C, D)
 * - Các phiếu chi vận hành định kỳ theo tuần / đợt phát sinh (chiến dịch ads, bảo trì, vật tư, đóng gói, phí riêng SP)
 */
function generateRichCostLedger(params: {
	prefix: string;
	coreItems: Omit<CostLedgerItem, 'id' | 'code'>[];
	weeklyTemplates: {
		namePrefix: string;
		group: CostGroupCode;
		baseAmount: number;
		weeks: number;
		productId?: string;
		scaleWithOperation?: boolean;
	}[];
}): CostLedgerItem[] {
	const items: CostLedgerItem[] = [];
	let seq = 1;

	for (const core of params.coreItems) {
		items.push({
			...core,
			id: `${params.prefix}-c-${seq}`,
			code: `PC${String(seq).padStart(3, '0')}`
		});
		seq++;
	}

	for (const tpl of params.weeklyTemplates) {
		for (let w = 1; w <= tpl.weeks; w++) {
			const wave = 1 + 0.08 * Math.sin(w * 1.4 + seq);
			const amount = Math.max(50_000, Math.round((tpl.baseAmount * wave) / 10_000) * 10_000);
			items.push({
				id: `${params.prefix}-c-${seq}`,
				code: `PC${String(seq).padStart(3, '0')}`,
				name: `${tpl.namePrefix} — Đợt ${w}`,
				group: tpl.group,
				basis: 'fixed',
				amount,
				scaleWithOperation: tpl.scaleWithOperation ?? false,
				active: true,
				productId: tpl.productId,
				note: `Giao dịch sổ quỹ phát sinh kỳ tháng 12`
			});
			seq++;
		}
	}

	return items;
}

/**
 * Xây dựng 3 bộ dữ liệu mẫu Prefill phong phú:
 * - Mỗi bộ gồm 5 sản phẩm
 * - 60–75 lượt nhập kho (12–15 lượt/SP)
 * - 60–70 giao dịch sổ quỹ (gồm cả phiếu chi chung và phiếu chi gắn riêng từng SP)
 */
function buildRetailPreset(): FinancialScenarioInput {
	const products: ProductItem[] = [
		{
			id: 'ret-sp1',
			sku: 'SM-001',
			name: 'Áo sơ mi Oxford nam cao cấp',
			category: 'Áo sơ mi',
			active: true,
			price: 365_000,
			unitCost: 165_000,
			stockQuantity: 90,
			importBatches: generateImportBatches({
				prefix: 'ret',
				startIndex: 1,
				count: 14,
				baseQty: 26,
				baseUnitCost: 162_000,
				costDriftPerBatch: 900,
				shippingPerBatch: 95_000,
				supplierNote: 'Xưởng dệt may Hà Đông'
			}),
			expectedQuantity: 380,
			adjustments: defaultProductAdjustments({ importCycleDays: 7, batchQuantity: 90, operationScale: 1.0 }),
			useTieredWholesale: false,
			interpolationMethod: 'cubic-spline',
			wholesaleTiers: [
				{ x: 100, y: 182_000 },
				{ x: 250, y: 168_000 },
				{ x: 450, y: 156_000 },
				{ x: 700, y: 146_000 }
			],
			demandMode: 'fitted',
			demandModelType: 'power',
			demandSamples: [
				{ x: 270_000, y: 560 },
				{ x: 315_000, y: 455 },
				{ x: 365_000, y: 380 },
				{ x: 420_000, y: 310 },
				{ x: 480_000, y: 248 }
			]
		},
		{
			id: 'ret-sp2',
			sku: 'QA-002',
			name: 'Quần tây công sở slimfit',
			category: 'Quần âu',
			active: true,
			price: 445_000,
			unitCost: 212_000,
			stockQuantity: 40,
			importBatches: generateImportBatches({
				prefix: 'ret',
				startIndex: 15,
				count: 12,
				baseQty: 16,
				baseUnitCost: 210_000,
				costDriftPerBatch: 750,
				shippingPerBatch: 85_000,
				supplierNote: 'Xưởng may Bình Tân'
			}),
			// Dự kiến bán 260 > sẵn có ~232 -> kích hoạt cảnh báo thiếu hàng thực tế để demo!
			expectedQuantity: 260,
			adjustments: defaultProductAdjustments({ importCycleDays: 10, batchQuantity: 80, operationScale: 1.0 }),
			useTieredWholesale: false,
			interpolationMethod: 'piecewise-linear',
			wholesaleTiers: [
				{ x: 80, y: 222_000 },
				{ x: 200, y: 210_000 },
				{ x: 400, y: 196_000 }
			],
			demandMode: 'fixed',
			demandModelType: 'linear',
			demandSamples: [
				{ x: 380_000, y: 320 },
				{ x: 445_000, y: 260 },
				{ x: 510_000, y: 195 }
			]
		},
		{
			id: 'ret-sp3',
			sku: 'PL-003',
			name: 'Áo polo cá sấu thoáng mát',
			category: 'Áo thun',
			active: true,
			price: 285_000,
			unitCost: 124_000,
			stockQuantity: 110,
			importBatches: generateImportBatches({
				prefix: 'ret',
				startIndex: 27,
				count: 14,
				baseQty: 24,
				baseUnitCost: 126_000,
				costDriftPerBatch: -450,
				shippingPerBatch: 70_000,
				supplierNote: 'NCC vải cá sấu Tân Bình'
			}),
			expectedQuantity: 360,
			adjustments: defaultProductAdjustments({ importCycleDays: 7, batchQuantity: 100, operationScale: 1.0 }),
			useTieredWholesale: false,
			interpolationMethod: 'cubic-spline',
			wholesaleTiers: [
				{ x: 100, y: 134_000 },
				{ x: 250, y: 124_000 },
				{ x: 500, y: 114_000 }
			],
			demandMode: 'fixed',
			demandModelType: 'linear',
			demandSamples: [
				{ x: 235_000, y: 440 },
				{ x: 285_000, y: 360 },
				{ x: 335_000, y: 275 }
			]
		},
		{
			id: 'ret-sp4',
			sku: 'AK-004',
			name: 'Áo khoác kaki 2 lớp chống gió',
			category: 'Áo khoác',
			active: true,
			price: 560_000,
			unitCost: 278_000,
			stockQuantity: 65,
			importBatches: generateImportBatches({
				prefix: 'ret',
				startIndex: 41,
				count: 12,
				baseQty: 14,
				baseUnitCost: 274_000,
				costDriftPerBatch: 1_200,
				shippingPerBatch: 110_000,
				supplierNote: 'Xưởng áo khoác Gia Lâm'
			}),
			expectedQuantity: 185,
			adjustments: defaultProductAdjustments({ importCycleDays: 12, batchQuantity: 60, operationScale: 1.0 }),
			useTieredWholesale: false,
			interpolationMethod: 'newton',
			wholesaleTiers: [
				{ x: 50, y: 295_000 },
				{ x: 150, y: 278_000 },
				{ x: 300, y: 260_000 }
			],
			demandMode: 'fixed',
			demandModelType: 'exponential',
			demandSamples: [
				{ x: 470_000, y: 255 },
				{ x: 560_000, y: 185 },
				{ x: 650_000, y: 125 }
			]
		},
		{
			id: 'ret-sp5',
			sku: 'PK-005',
			name: 'Thắt lưng da bò khóa tự động',
			category: 'Phụ kiện',
			active: true,
			price: 225_000,
			unitCost: 84_000,
			stockQuantity: 95,
			importBatches: generateImportBatches({
				prefix: 'ret',
				startIndex: 53,
				count: 12,
				baseQty: 16,
				baseUnitCost: 85_000,
				costDriftPerBatch: -250,
				shippingPerBatch: 50_000,
				supplierNote: 'Xưởng đồ da Phú Xuyên'
			}),
			expectedQuantity: 220,
			adjustments: defaultProductAdjustments({ importCycleDays: 15, batchQuantity: 80, operationScale: 1.0 }),
			useTieredWholesale: false,
			interpolationMethod: 'piecewise-linear',
			wholesaleTiers: [
				{ x: 80, y: 90_000 },
				{ x: 200, y: 82_000 },
				{ x: 400, y: 74_000 }
			],
			demandMode: 'fixed',
			demandModelType: 'linear',
			demandSamples: [
				{ x: 185_000, y: 275 },
				{ x: 225_000, y: 220 },
				{ x: 270_000, y: 160 }
			]
		}
	];

	// 14 core items + 52 weekly/periodic cashbook vouchers = 66 giao dịch sổ quỹ
	const costItems = generateRichCostLedger({
		prefix: 'ret',
		coreItems: [
			{ name: 'Phí kiểm đếm & nhập kho mỗi phiếu nhập', group: 'A', basis: 'per_order', amount: 85_000, scaleWithOperation: false, active: true },
			{ name: 'Túi giấy in logo, tem mác & móc treo', group: 'B', basis: 'per_unit', amount: 7_500, scaleWithOperation: false, active: true },
			{ name: 'Lưu kho, chống ẩm & bảo quản tồn kho BQ', group: 'B', basis: 'per_inventory', amount: 4_500, scaleWithOperation: false, active: true },
			{ name: 'Hao hụt lỗi đường may & đổi trả hàng lỗi', group: 'B', basis: 'percent_cogs', amount: 1.4, scaleWithOperation: false, active: true },
			{ name: 'Thuê kho phụ lưu trữ hàng theo mùa', group: 'B', basis: 'fixed', amount: 6_500_000, scaleWithOperation: true, active: true },
			{ name: 'Thuê mặt bằng cửa hàng chính (2 tầng)', group: 'C', basis: 'fixed', amount: 34_000_000, scaleWithOperation: true, active: true },
			{ name: 'Lương cứng nhân viên bán hàng & thu ngân (5 người)', group: 'C', basis: 'fixed', amount: 38_000_000, scaleWithOperation: true, active: true },
			{ name: 'Lương quản lý cửa hàng & kế toán bán thời gian', group: 'C', basis: 'fixed', amount: 14_500_000, scaleWithOperation: true, active: true },
			{ name: 'Phần mềm quản lý bán hàng POS & hóa đơn điện tử', group: 'C', basis: 'fixed', amount: 1_200_000, scaleWithOperation: false, active: true },
			{ name: 'Phí quẹt thẻ POS, QR & ví điện tử', group: 'C', basis: 'percent_revenue', amount: 1.4, scaleWithOperation: false, active: true },
			{ name: 'Lãi vay vốn lưu động ngân hàng', group: 'D', basis: 'fixed', amount: 3_800_000, scaleWithOperation: false, active: true },
			{ name: 'Thuế khoán & dự phòng rủi ro hoàn hàng', group: 'D', basis: 'percent_revenue', amount: 3.2, scaleWithOperation: false, active: true },
			{ name: 'Hộp cứng quà tặng riêng cho Thắt lưng da', group: 'B', basis: 'per_unit', amount: 12_000, scaleWithOperation: false, active: true, productId: 'ret-sp5' },
			{ name: 'Hoa hồng tư vấn bán Áo khoác kaki', group: 'C', basis: 'percent_revenue', amount: 2.5, scaleWithOperation: false, active: true, productId: 'ret-sp4' }
		],
		weeklyTemplates: [
			{ namePrefix: 'Chiến dịch Facebook Ads — Áo sơ mi Oxford', group: 'D', baseAmount: 1_850_000, weeks: 8, productId: 'ret-sp1' },
			{ namePrefix: 'Chiến dịch TikTok Ads toàn cửa hàng', group: 'D', baseAmount: 1_650_000, weeks: 8, scaleWithOperation: true },
			{ namePrefix: 'Cước giao hàng nhanh nội thành (ship khách)', group: 'B', baseAmount: 980_000, weeks: 8 },
			{ namePrefix: 'Thanh toán điện chiếu sáng & điều hòa cửa hàng', group: 'C', baseAmount: 1_450_000, weeks: 6, scaleWithOperation: true },
			{ namePrefix: 'Bốc xếp & xe ba gác vận chuyển hàng về kho', group: 'A', baseAmount: 420_000, weeks: 8 },
			{ namePrefix: 'Vật tư vệ sinh, nước uống, sửa chữa trưng bày', group: 'C', baseAmount: 480_000, weeks: 6 },
			{ namePrefix: 'Chụp ảnh lookbook, voucher & CSKH thành viên', group: 'D', baseAmount: 950_000, weeks: 8 }
		]
	});

	return {
		id: 'preset-retail',
		name: 'Cửa hàng bán lẻ thời trang',
		businessType: 'retail',
		description:
			'5 sản phẩm thời trang chủ lực · 64 lượt nhập kho phân bổ theo kỳ · 66 giao dịch sổ quỹ (A–D) và chi phí gắn riêng sản phẩm.',
		selectedProductId: 'ret-sp1',
		products,
		costItems,
		solverTolerance: 1e-4
	};
}

function buildMinimartPreset(): FinancialScenarioInput {
	const products: ProductItem[] = [
		{
			id: 'mm-sp1',
			sku: 'FMCG-01',
			name: 'Sữa tươi tiệt trùng (Lốc 4 hộp)',
			category: 'Sữa & Đồ uống',
			active: true,
			price: 38_000,
			unitCost: 27_800,
			stockQuantity: 350,
			importBatches: generateImportBatches({
				prefix: 'mm',
				startIndex: 1,
				count: 15,
				baseQty: 145,
				baseUnitCost: 27_500,
				costDriftPerBatch: 80,
				shippingPerBatch: 65_000,
				supplierNote: 'NPP Sữa Vinamilk khu vực'
			}),
			expectedQuantity: 2_200,
			adjustments: defaultProductAdjustments({ importCycleDays: 3, batchQuantity: 220, operationScale: 1.0 }),
			useTieredWholesale: false,
			interpolationMethod: 'piecewise-linear',
			wholesaleTiers: [
				{ x: 500, y: 29_000 },
				{ x: 1500, y: 28_000 },
				{ x: 3000, y: 26_800 }
			],
			demandMode: 'fitted',
			demandModelType: 'linear',
			demandSamples: [
				{ x: 33_000, y: 2_680 },
				{ x: 35_500, y: 2_450 },
				{ x: 38_000, y: 2_200 },
				{ x: 41_000, y: 1_860 },
				{ x: 44_000, y: 1_510 }
			]
		},
		{
			id: 'mm-sp2',
			sku: 'FMCG-02',
			name: 'Gạo thơm ST25 (Túi 5kg)',
			category: 'Lương thực',
			active: true,
			price: 178_000,
			unitCost: 139_000,
			stockQuantity: 120,
			importBatches: generateImportBatches({
				prefix: 'mm',
				startIndex: 16,
				count: 12,
				baseQty: 42,
				baseUnitCost: 137_500,
				costDriftPerBatch: 350,
				shippingPerBatch: 110_000,
				supplierNote: 'Đại lý gạo Sóc Trăng'
			}),
			expectedQuantity: 540,
			adjustments: defaultProductAdjustments({ importCycleDays: 7, batchQuantity: 120, operationScale: 1.0 }),
			useTieredWholesale: false,
			interpolationMethod: 'piecewise-linear',
			wholesaleTiers: [
				{ x: 150, y: 143_000 },
				{ x: 500, y: 137_000 }
			],
			demandMode: 'fixed',
			demandModelType: 'linear',
			demandSamples: [
				{ x: 165_000, y: 620 },
				{ x: 178_000, y: 540 },
				{ x: 195_000, y: 430 }
			]
		},
		{
			id: 'mm-sp3',
			sku: 'FMCG-03',
			name: 'Nước giặt xả cửa trước (Can 3.5L)',
			category: 'Hóa mỹ phẩm',
			active: true,
			price: 152_000,
			unitCost: 108_000,
			stockQuantity: 110,
			importBatches: generateImportBatches({
				prefix: 'mm',
				startIndex: 28,
				count: 12,
				baseQty: 34,
				baseUnitCost: 109_000,
				costDriftPerBatch: -200,
				shippingPerBatch: 90_000,
				supplierNote: 'NPP Hóa mỹ phẩm miền Bắc'
			}),
			expectedQuantity: 450,
			adjustments: defaultProductAdjustments({ importCycleDays: 10, batchQuantity: 140, operationScale: 1.0 }),
			useTieredWholesale: false,
			interpolationMethod: 'piecewise-linear',
			wholesaleTiers: [
				{ x: 120, y: 112_000 },
				{ x: 450, y: 104_000 }
			],
			demandMode: 'fixed',
			demandModelType: 'linear',
			demandSamples: [
				{ x: 138_000, y: 520 },
				{ x: 152_000, y: 450 },
				{ x: 168_000, y: 360 }
			]
		},
		{
			id: 'mm-sp4',
			sku: 'FMCG-04',
			name: 'Combo rau củ & thực phẩm tươi mỗi ngày',
			category: 'Thực phẩm tươi',
			active: true,
			price: 72_000,
			unitCost: 48_500,
			stockQuantity: 70,
			importBatches: generateImportBatches({
				prefix: 'mm',
				startIndex: 40,
				count: 15,
				baseQty: 78,
				baseUnitCost: 48_000,
				costDriftPerBatch: 150,
				shippingPerBatch: 85_000,
				supplierNote: 'HTX Nông sản sạch'
			}),
			expectedQuantity: 1_280,
			adjustments: defaultProductAdjustments({ importCycleDays: 2, batchQuantity: 90, operationScale: 1.0 }),
			useTieredWholesale: false,
			interpolationMethod: 'piecewise-linear',
			wholesaleTiers: [
				{ x: 300, y: 50_000 },
				{ x: 1200, y: 46_500 }
			],
			demandMode: 'fixed',
			demandModelType: 'linear',
			demandSamples: [
				{ x: 64_000, y: 1_450 },
				{ x: 72_000, y: 1_280 },
				{ x: 82_000, y: 1_040 }
			]
		},
		{
			id: 'mm-sp5',
			sku: 'FMCG-05',
			name: 'Dầu ăn thực vật cao cấp (Chai 2L)',
			category: 'Gia vị & Dầu ăn',
			active: true,
			price: 118_000,
			unitCost: 89_000,
			stockQuantity: 95,
			importBatches: generateImportBatches({
				prefix: 'mm',
				startIndex: 55,
				count: 12,
				baseQty: 38,
				baseUnitCost: 88_000,
				costDriftPerBatch: 250,
				shippingPerBatch: 75_000,
				supplierNote: 'NPP Thực phẩm đóng gói'
			}),
			expectedQuantity: 490,
			adjustments: defaultProductAdjustments({ importCycleDays: 8, batchQuantity: 120, operationScale: 1.0 }),
			useTieredWholesale: false,
			interpolationMethod: 'piecewise-linear',
			wholesaleTiers: [
				{ x: 150, y: 92_000 },
				{ x: 500, y: 86_000 }
			],
			demandMode: 'fixed',
			demandModelType: 'linear',
			demandSamples: [
				{ x: 108_000, y: 560 },
				{ x: 118_000, y: 490 },
				{ x: 130_000, y: 400 }
			]
		}
	];

	const costItems = generateRichCostLedger({
		prefix: 'mm',
		coreItems: [
			{ name: 'Phí nhận & kiểm đếm mỗi lượt nhập hàng', group: 'A', basis: 'per_order', amount: 55_000, scaleWithOperation: false, active: true },
			{ name: 'Túi sinh học & bao bì tại quầy thu ngân', group: 'B', basis: 'per_unit', amount: 1_200, scaleWithOperation: false, active: true },
			{ name: 'Bảo quản mát & tồn kho bình quân', group: 'B', basis: 'per_inventory', amount: 2_200, scaleWithOperation: false, active: true },
			{ name: 'Hao hụt cận date & thực phẩm tươi sống', group: 'B', basis: 'percent_cogs', amount: 1.8, scaleWithOperation: false, active: true },
			{ name: 'Thuê mặt bằng siêu thị mini 110m²', group: 'C', basis: 'fixed', amount: 26_000_000, scaleWithOperation: true, active: true },
			{ name: 'Lương nhân viên 2 ca (4 thu ngân & xếp kệ)', group: 'C', basis: 'fixed', amount: 28_000_000, scaleWithOperation: true, active: true },
			{ name: 'Phần mềm POS siêu thị & máy in hóa đơn', group: 'C', basis: 'fixed', amount: 1_100_000, scaleWithOperation: false, active: true },
			{ name: 'Phí thanh toán QR / quẹt thẻ', group: 'C', basis: 'percent_revenue', amount: 0.7, scaleWithOperation: false, active: true },
			{ name: 'Thuế khoán & dự phòng thất thoát siêu thị', group: 'D', basis: 'percent_revenue', amount: 2.0, scaleWithOperation: false, active: true },
			{ name: 'Khay xốp & màng bọc riêng cho Combo rau củ tươi', group: 'B', basis: 'per_unit', amount: 2_000, scaleWithOperation: false, active: true, productId: 'mm-sp4' }
		],
		weeklyTemplates: [
			{ namePrefix: 'Tiền điện hệ thống tủ đông & tủ mát', group: 'C', baseAmount: 1_650_000, weeks: 8, scaleWithOperation: true },
			{ namePrefix: 'Xe chở hàng sáng sớm từ chợ đầu mối', group: 'A', baseAmount: 380_000, weeks: 10 },
			{ namePrefix: 'Ship đơn giao tận chung cư khu dân cư', group: 'B', baseAmount: 520_000, weeks: 8 },
			{ namePrefix: 'In tờ rơi khuyến mãi & Zalo OA khu dân cư', group: 'D', baseAmount: 680_000, weeks: 8 },
			{ namePrefix: 'Bảo trì tủ lạnh, cân điện tử & vệ sinh quầy', group: 'C', baseAmount: 420_000, weeks: 8 },
			{ namePrefix: 'Hủy hàng lỗi date & kiểm kê định kỳ', group: 'D', baseAmount: 490_000, weeks: 8 }
		]
	});

	return {
		id: 'preset-minimart',
		name: 'Siêu thị mini khu dân cư',
		businessType: 'minimart',
		description:
			'5 nhóm hàng FMCG quay vòng nhanh · 66 lượt nhập kho · 60 giao dịch sổ quỹ vận hành thực tế.',
		selectedProductId: 'mm-sp1',
		products,
		costItems,
		solverTolerance: 1e-4
	};
}

function buildEcommercePreset(): FinancialScenarioInput {
	const products: ProductItem[] = [
		{
			id: 'ec-sp1',
			sku: 'TECH-01',
			name: 'Tai nghe Bluetooth ANC chống ồn',
			category: 'Âm thanh',
			active: true,
			price: 299_000,
			unitCost: 130_000,
			stockQuantity: 140,
			importBatches: generateImportBatches({
				prefix: 'ec',
				startIndex: 1,
				count: 14,
				baseQty: 36,
				baseUnitCost: 133_000,
				costDriftPerBatch: -450,
				shippingPerBatch: 160_000,
				supplierNote: 'Nhập lô xưởng Thâm Quyến'
			}),
			expectedQuantity: 540,
			adjustments: defaultProductAdjustments({ importCycleDays: 10, batchQuantity: 180, operationScale: 1.0 }),
			useTieredWholesale: false,
			interpolationMethod: 'cubic-spline',
			wholesaleTiers: [
				{ x: 150, y: 142_000 },
				{ x: 400, y: 132_000 },
				{ x: 800, y: 120_000 }
			],
			demandMode: 'fitted',
			demandModelType: 'exponential',
			demandSamples: [
				{ x: 239_000, y: 840 },
				{ x: 269_000, y: 670 },
				{ x: 299_000, y: 540 },
				{ x: 339_000, y: 385 },
				{ x: 389_000, y: 245 }
			]
		},
		{
			id: 'ec-sp2',
			sku: 'TECH-02',
			name: 'Sạc nhanh GaN 65W 3 cổng',
			category: 'Củ cáp sạc',
			active: true,
			price: 229_000,
			unitCost: 96_000,
			stockQuantity: 110,
			importBatches: generateImportBatches({
				prefix: 'ec',
				startIndex: 15,
				count: 12,
				baseQty: 32,
				baseUnitCost: 97_000,
				costDriftPerBatch: -200,
				shippingPerBatch: 125_000,
				supplierNote: 'Lô củ sạc GaN chính ngạch'
			}),
			expectedQuantity: 440,
			adjustments: defaultProductAdjustments({ importCycleDays: 10, batchQuantity: 150, operationScale: 1.0 }),
			useTieredWholesale: false,
			interpolationMethod: 'piecewise-linear',
			wholesaleTiers: [
				{ x: 100, y: 102_000 },
				{ x: 500, y: 90_000 }
			],
			demandMode: 'fixed',
			demandModelType: 'linear',
			demandSamples: [
				{ x: 195_000, y: 530 },
				{ x: 229_000, y: 440 },
				{ x: 265_000, y: 330 }
			]
		},
		{
			id: 'ec-sp3',
			sku: 'TECH-03',
			name: 'Giá đỡ laptop nhôm gấp gọn',
			category: 'Phụ kiện bàn làm việc',
			active: true,
			price: 149_000,
			unitCost: 54_000,
			stockQuantity: 150,
			importBatches: generateImportBatches({
				prefix: 'ec',
				startIndex: 27,
				count: 12,
				baseQty: 30,
				baseUnitCost: 53_000,
				costDriftPerBatch: 180,
				shippingPerBatch: 95_000,
				supplierNote: 'Lô phụ kiện nhôm CNC'
			}),
			expectedQuantity: 420,
			adjustments: defaultProductAdjustments({ importCycleDays: 12, batchQuantity: 140, operationScale: 1.0 }),
			useTieredWholesale: false,
			interpolationMethod: 'piecewise-linear',
			wholesaleTiers: [
				{ x: 100, y: 58_000 },
				{ x: 500, y: 49_000 }
			],
			demandMode: 'fixed',
			demandModelType: 'linear',
			demandSamples: [
				{ x: 125_000, y: 510 },
				{ x: 149_000, y: 420 },
				{ x: 179_000, y: 315 }
			]
		},
		{
			id: 'ec-sp4',
			sku: 'TECH-04',
			name: 'Chuột không dây Silent Pin sạc',
			category: 'Thiết bị ngoại vi',
			active: true,
			price: 189_000,
			unitCost: 76_000,
			stockQuantity: 100,
			importBatches: generateImportBatches({
				prefix: 'ec',
				startIndex: 39,
				count: 12,
				baseQty: 26,
				baseUnitCost: 75_000,
				costDriftPerBatch: 250,
				shippingPerBatch: 100_000,
				supplierNote: 'Nhập lô thiết bị văn phòng'
			}),
			expectedQuantity: 380,
			adjustments: defaultProductAdjustments({ importCycleDays: 10, batchQuantity: 120, operationScale: 1.0 }),
			useTieredWholesale: false,
			interpolationMethod: 'piecewise-linear',
			wholesaleTiers: [
				{ x: 100, y: 80_000 },
				{ x: 400, y: 71_000 }
			],
			demandMode: 'fixed',
			demandModelType: 'linear',
			demandSamples: [
				{ x: 159_000, y: 460 },
				{ x: 189_000, y: 380 },
				{ x: 219_000, y: 290 }
			]
		},
		{
			id: 'ec-sp5',
			sku: 'TECH-05',
			name: 'Hub chuyển đổi Type-C 7-in-1 4K',
			category: 'Củ cáp sạc',
			active: true,
			price: 259_000,
			unitCost: 115_000,
			stockQuantity: 75,
			importBatches: generateImportBatches({
				prefix: 'ec',
				startIndex: 51,
				count: 12,
				baseQty: 20,
				baseUnitCost: 113_000,
				costDriftPerBatch: 400,
				shippingPerBatch: 115_000,
				supplierNote: 'Lô Hub Type-C chính ngạch'
			}),
			expectedQuantity: 340,
			adjustments: defaultProductAdjustments({ importCycleDays: 12, batchQuantity: 100, operationScale: 1.0 }),
			useTieredWholesale: false,
			interpolationMethod: 'piecewise-linear',
			wholesaleTiers: [
				{ x: 100, y: 120_000 },
				{ x: 400, y: 108_000 }
			],
			demandMode: 'fixed',
			demandModelType: 'linear',
			demandSamples: [
				{ x: 225_000, y: 410 },
				{ x: 259_000, y: 340 },
				{ x: 299_000, y: 255 }
			]
		}
	];

	const costItems = generateRichCostLedger({
		prefix: 'ec',
		coreItems: [
			{ name: 'Phí thủ tục kiểm hóa & nhập kho mỗi lô', group: 'A', basis: 'per_order', amount: 110_000, scaleWithOperation: false, active: true },
			{ name: 'Hộp carton, xốp chống sốc & tem vận đơn', group: 'B', basis: 'per_unit', amount: 9_500, scaleWithOperation: false, active: true },
			{ name: 'Thuê kho đóng hàng TMĐT & bàn soạn đơn', group: 'B', basis: 'fixed', amount: 9_500_000, scaleWithOperation: true, active: true },
			{ name: 'Bảo hành đổi mới 1-1 & lỗi vận chuyển', group: 'B', basis: 'percent_cogs', amount: 1.8, scaleWithOperation: false, active: true },
			{ name: 'Lương nhân sự đóng gói, CSKH & vận hành sàn (4 người)', group: 'C', basis: 'fixed', amount: 29_000_000, scaleWithOperation: true, active: true },
			{ name: 'Phí sàn Shopee/TikTok, Freeship Xtra & thanh toán', group: 'C', basis: 'percent_revenue', amount: 12.0, scaleWithOperation: false, active: true },
			{ name: 'Dự phòng bom hàng, hoàn đơn & thuế TMĐT', group: 'D', basis: 'percent_revenue', amount: 4.8, scaleWithOperation: false, active: true },
			{ name: 'Ads nội sàn riêng cho Tai nghe Bluetooth ANC', group: 'D', basis: 'percent_revenue', amount: 4.5, scaleWithOperation: false, active: true, productId: 'ec-sp1' },
			{ name: 'Tem bảo hành QR & hộp chống sốc riêng Sạc GaN', group: 'B', basis: 'per_unit', amount: 6_000, scaleWithOperation: false, active: true, productId: 'ec-sp2' }
		],
		weeklyTemplates: [
			{ namePrefix: 'Nạp ngân sách Shopee / TikTok Shop Ads', group: 'D', baseAmount: 2_600_000, weeks: 10, scaleWithOperation: true },
			{ namePrefix: 'Booking KOC / Affiliate review sản phẩm', group: 'D', baseAmount: 1_850_000, weeks: 8 },
			{ namePrefix: 'Thuê host livestream & thiết bị studio', group: 'C', baseAmount: 1_200_000, weeks: 8 },
			{ namePrefix: 'Mua băng keo, túi niêm phong & giấy in nhiệt', group: 'B', baseAmount: 650_000, weeks: 8 },
			{ namePrefix: 'Phí xe giao hàng ra bưu cục & lưu kho tạm', group: 'B', baseAmount: 480_000, weeks: 8 },
			{ namePrefix: 'Phần mềm quản lý đa sàn & tool chăm sóc đơn', group: 'C', baseAmount: 550_000, weeks: 6 },
			{ namePrefix: 'Voucher đồng tài trợ Flash Sale ngày đôi', group: 'D', baseAmount: 1_400_000, weeks: 6 }
		]
	});

	return {
		id: 'preset-ecommerce',
		name: 'Gian hàng Sàn TMĐT',
		businessType: 'ecommerce',
		description:
			'5 phụ kiện công nghệ chủ lực · 62 lượt nhập kho · 63 giao dịch sổ quỹ Shopee/TikTok Shop.',
		selectedProductId: 'ec-sp1',
		products,
		costItems,
		solverTolerance: 1e-4
	};
}

export const PRESET_SCENARIOS: FinancialScenarioInput[] = [
	buildRetailPreset(),
	buildMinimartPreset(),
	buildEcommercePreset()
];

export function clonePreset(id: string): FinancialScenarioInput {
	const found = PRESET_SCENARIOS.find((p) => p.id === id) ?? PRESET_SCENARIOS[0];
	return clonePlain(found);
}

export function createProductItem(
	existingCount: number,
	draft?: Partial<
		Pick<
			ProductItem,
			'sku' | 'name' | 'category' | 'price' | 'unitCost' | 'expectedQuantity' | 'stockQuantity'
		>
	>
): ProductItem {
	const nextNum = String(existingCount + 1).padStart(3, '0');
	const price = draft?.price ?? 250_000;
	const unitCost = draft?.unitCost ?? Math.round(price * 0.55);
	const qty = draft?.expectedQuantity ?? 100;
	const stock = draft?.stockQuantity ?? Math.round(qty * 0.5);

	return {
		id: `sp-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
		sku: draft?.sku?.trim() || `SP-${nextNum}`,
		name: draft?.name?.trim() || `Sản phẩm mới ${nextNum}`,
		category: draft?.category?.trim() || 'Chung',
		active: true,
		price,
		unitCost,
		stockQuantity: Math.max(0, stock),
		importBatches: [],
		expectedQuantity: qty,
		adjustments: defaultProductAdjustments({ batchQuantity: Math.max(20, Math.round(qty * 0.6)) }),
		useTieredWholesale: false,
		interpolationMethod: 'piecewise-linear',
		wholesaleTiers: [
			{ x: 50, y: Math.round(unitCost * 1.06) },
			{ x: 200, y: unitCost },
			{ x: 500, y: Math.round(unitCost * 0.92) }
		],
		demandMode: 'fixed',
		demandModelType: 'power',
		demandSamples: [
			{ x: Math.round(price * 0.8), y: Math.round(qty * 1.35) },
			{ x: price, y: qty },
			{ x: Math.round(price * 1.25), y: Math.max(5, Math.round(qty * 0.7)) }
		]
	};
}

export function createImportBatch(
	existingBatchCount: number,
	draft: {
		date?: string;
		quantity: number;
		unitCost: number;
		shippingFee?: number;
		note?: string;
	}
): ProductImportBatch {
	const nextNum = String(existingBatchCount + 1).padStart(3, '0');
	const today = new Date().toISOString().slice(0, 10);
	return {
		id: `pn-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
		code: `PN${nextNum}`,
		date: draft.date?.trim() || today,
		quantity: Math.max(1, draft.quantity),
		unitCost: Math.max(0, draft.unitCost),
		shippingFee: Math.max(0, draft.shippingFee ?? 0),
		note: draft.note?.trim() || undefined
	};
}

export function createCostLedgerItem(
	existingCount: number,
	draft: {
		name: string;
		group: CostGroupCode;
		basis: CostBasisType;
		amount: number;
		scaleWithOperation?: boolean;
		productId?: string;
		note?: string;
	}
): CostLedgerItem {
	const nextNum = String(existingCount + 1).padStart(3, '0');
	return {
		id: `pc-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
		code: `PC${nextNum}`,
		name: draft.name.trim() || `Khoản chi mới ${nextNum}`,
		group: draft.group,
		basis: draft.basis,
		amount: Math.max(0, draft.amount),
		scaleWithOperation: draft.scaleWithOperation ?? draft.basis === 'fixed',
		active: true,
		productId: draft.productId || undefined,
		note: draft.note?.trim() || undefined
	};
}
