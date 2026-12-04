import { clonePlain } from './clone';
import type {
	CostBasisType,
	CostGroupCode,
	CostLedgerItem,
	FinancialScenarioInput,
	ProductItem
} from './types';

/**
 * 3 mô hình cửa hàng mẫu với danh sách NHIỀU sản phẩm và Sổ quỹ NHIỀU khoản chi phí (A–D).
 */
export const PRESET_SCENARIOS: FinancialScenarioInput[] = [
	{
		id: 'preset-retail',
		name: 'Cửa hàng bán lẻ thời trang',
		businessType: 'retail',
		description:
			'Cửa hàng mặt phố kinh doanh nhiều dòng sản phẩm thời trang, có bảng giá sỉ nội suy và sổ chi phí chi tiết.',
		selectedProductId: 'ret-sp1',
		products: [
			{
				id: 'ret-sp1',
				sku: 'SM-001',
				name: 'Áo sơ mi Oxford nam',
				category: 'Áo sơ mi',
				active: true,
				price: 340_000,
				unitCost: 168_000,
				expectedQuantity: 210,
				useTieredWholesale: true,
				interpolationMethod: 'cubic-spline',
				wholesaleTiers: [
					{ x: 50, y: 185_000 },
					{ x: 150, y: 170_000 },
					{ x: 300, y: 156_000 },
					{ x: 500, y: 145_000 }
				],
				demandMode: 'fitted',
				demandModelType: 'power',
				demandSamples: [
					{ x: 260_000, y: 310 },
					{ x: 300_000, y: 255 },
					{ x: 340_000, y: 210 },
					{ x: 390_000, y: 168 },
					{ x: 450_000, y: 130 }
				]
			},
			{
				id: 'ret-sp2',
				sku: 'QA-002',
				name: 'Quần tây công sở slimfit',
				category: 'Quần âu',
				active: true,
				price: 420_000,
				unitCost: 215_000,
				expectedQuantity: 135,
				useTieredWholesale: false,
				interpolationMethod: 'piecewise-linear',
				wholesaleTiers: [
					{ x: 50, y: 225_000 },
					{ x: 200, y: 205_000 }
				],
				demandMode: 'fixed',
				demandModelType: 'linear',
				demandSamples: [
					{ x: 360_000, y: 175 },
					{ x: 420_000, y: 135 },
					{ x: 480_000, y: 95 }
				]
			},
			{
				id: 'ret-sp3',
				sku: 'PL-003',
				name: 'Áo polo cá sấu thoáng mát',
				category: 'Áo thun',
				active: true,
				price: 265_000,
				unitCost: 122_000,
				expectedQuantity: 180,
				useTieredWholesale: false,
				interpolationMethod: 'piecewise-linear',
				wholesaleTiers: [
					{ x: 50, y: 132_000 },
					{ x: 250, y: 118_000 }
				],
				demandMode: 'fixed',
				demandModelType: 'linear',
				demandSamples: [
					{ x: 220_000, y: 230 },
					{ x: 265_000, y: 180 },
					{ x: 310_000, y: 135 }
				]
			},
			{
				id: 'ret-sp4',
				sku: 'PK-004',
				name: 'Thắt lưng da khóa tự động',
				category: 'Phụ kiện',
				active: true,
				price: 195_000,
				unitCost: 78_000,
				expectedQuantity: 95,
				useTieredWholesale: false,
				interpolationMethod: 'piecewise-linear',
				wholesaleTiers: [
					{ x: 50, y: 82_000 },
					{ x: 150, y: 74_000 }
				],
				demandMode: 'fixed',
				demandModelType: 'linear',
				demandSamples: [
					{ x: 160_000, y: 125 },
					{ x: 195_000, y: 95 },
					{ x: 230_000, y: 65 }
				]
			}
		],
		costItems: [
			{
				id: 'ret-c1',
				code: 'PC001',
				name: 'Phí đặt hàng & vận tải nhập lô từ xưởng',
				group: 'A',
				basis: 'per_order',
				amount: 1_200_000,
				scaleWithOperation: false,
				active: true,
				note: 'Tính theo số lần nhập hàng trong tháng'
			},
			{
				id: 'ret-c2',
				code: 'PC002',
				name: 'Đóng gói túi giấy, hộp & giao hàng nội thành',
				group: 'B',
				basis: 'per_unit',
				amount: 9_000,
				scaleWithOperation: false,
				active: true
			},
			{
				id: 'ret-c3',
				code: 'PC003',
				name: 'Chi phí lưu kho & bảo quản tồn bình quân',
				group: 'B',
				basis: 'per_inventory',
				amount: 5_500,
				scaleWithOperation: false,
				active: true
			},
			{
				id: 'ret-c4',
				code: 'PC004',
				name: 'Hao hụt, lỗi mốt & đổi trả lỗi sản xuất',
				group: 'B',
				basis: 'percent_cogs',
				amount: 1.5,
				scaleWithOperation: false,
				active: true
			},
			{
				id: 'ret-c5',
				code: 'PC005',
				name: 'Thuê kho phụ chứa hàng theo mùa',
				group: 'B',
				basis: 'fixed',
				amount: 4_500_000,
				scaleWithOperation: true,
				active: true
			},
			{
				id: 'ret-c6',
				code: 'PC006',
				name: 'Thuê mặt bằng cửa hàng mặt phố',
				group: 'C',
				basis: 'fixed',
				amount: 22_000_000,
				scaleWithOperation: true,
				active: true
			},
			{
				id: 'ret-c7',
				code: 'PC007',
				name: 'Lương nhân viên bán hàng & thu ngân (3 người)',
				group: 'C',
				basis: 'fixed',
				amount: 24_000_000,
				scaleWithOperation: true,
				active: true
			},
			{
				id: 'ret-c8',
				code: 'PC008',
				name: 'Điện, nước, internet & phần mềm quản lý POS',
				group: 'C',
				basis: 'fixed',
				amount: 4_200_000,
				scaleWithOperation: true,
				active: true
			},
			{
				id: 'ret-c9',
				code: 'PC009',
				name: 'Phí thanh toán thẻ / ví điện tử',
				group: 'C',
				basis: 'percent_revenue',
				amount: 1.5,
				scaleWithOperation: false,
				active: true
			},
			{
				id: 'ret-c10',
				code: 'PC010',
				name: 'Quảng cáo Facebook / TikTok & quản lý chung',
				group: 'D',
				basis: 'fixed',
				amount: 11_000_000,
				scaleWithOperation: true,
				active: true
			},
			{
				id: 'ret-c11',
				code: 'PC011',
				name: 'Lãi vay vốn lưu động ngân hàng',
				group: 'D',
				basis: 'fixed',
				amount: 2_500_000,
				scaleWithOperation: false,
				active: true
			},
			{
				id: 'ret-c12',
				code: 'PC012',
				name: 'Dự phòng rủi ro & thuế khoán doanh thu',
				group: 'D',
				basis: 'percent_revenue',
				amount: 3.5,
				scaleWithOperation: false,
				active: true
			}
		],
		adjustments: {
			enabled: true,
			importCycleDays: 15,
			batchQuantity: 300,
			operationScale: 1.0
		},
		uncertainty: {
			pricePercent: 5,
			quantityPercent: 12,
			purchaseCostPercent: 6,
			fixedCostPercent: 5
		},
		solverTolerance: 1e-4
	},
	{
		id: 'preset-minimart',
		name: 'Siêu thị mini khu dân cư',
		businessType: 'minimart',
		description:
			'Danh mục hàng tiêu dùng quay vòng nhanh, biên lãi mỏng, chu kỳ nhập ngắn và nhiều khoản chi vận hành.',
		selectedProductId: 'mm-sp1',
		products: [
			{
				id: 'mm-sp1',
				sku: 'FMCG-01',
				name: 'Sữa tươi tiệt trùng (Lốc 4 hộp)',
				category: 'Sữa & Đồ uống',
				active: true,
				price: 36_000,
				unitCost: 28_200,
				expectedQuantity: 1_450,
				useTieredWholesale: true,
				interpolationMethod: 'piecewise-linear',
				wholesaleTiers: [
					{ x: 400, y: 29_500 },
					{ x: 1000, y: 28_600 },
					{ x: 1800, y: 27_800 },
					{ x: 3000, y: 27_000 }
				],
				demandMode: 'fitted',
				demandModelType: 'linear',
				demandSamples: [
					{ x: 32_000, y: 1_760 },
					{ x: 34_000, y: 1_610 },
					{ x: 36_000, y: 1_450 },
					{ x: 39_000, y: 1_180 },
					{ x: 42_000, y: 920 }
				]
			},
			{
				id: 'mm-sp2',
				sku: 'FMCG-02',
				name: 'Gạo thơm ST25 (Túi 5kg)',
				category: 'Lương thực',
				active: true,
				price: 175_000,
				unitCost: 142_000,
				expectedQuantity: 420,
				useTieredWholesale: false,
				interpolationMethod: 'piecewise-linear',
				wholesaleTiers: [
					{ x: 100, y: 145_000 },
					{ x: 500, y: 139_000 }
				],
				demandMode: 'fixed',
				demandModelType: 'linear',
				demandSamples: [
					{ x: 160_000, y: 490 },
					{ x: 175_000, y: 420 },
					{ x: 195_000, y: 340 }
				]
			},
			{
				id: 'mm-sp3',
				sku: 'FMCG-03',
				name: 'Nước giặt xả cửa trước (Can 3.5L)',
				category: 'Hóa mỹ phẩm',
				active: true,
				price: 148_000,
				unitCost: 109_000,
				expectedQuantity: 360,
				useTieredWholesale: false,
				interpolationMethod: 'piecewise-linear',
				wholesaleTiers: [
					{ x: 100, y: 112_000 },
					{ x: 400, y: 105_000 }
				],
				demandMode: 'fixed',
				demandModelType: 'linear',
				demandSamples: [
					{ x: 135_000, y: 420 },
					{ x: 148_000, y: 360 },
					{ x: 165_000, y: 280 }
				]
			},
			{
				id: 'mm-sp4',
				sku: 'FMCG-04',
				name: 'Combo rau củ & thực phẩm tươi mỗi ngày',
				category: 'Thực phẩm tươi',
				active: true,
				price: 68_000,
				unitCost: 48_000,
				expectedQuantity: 980,
				useTieredWholesale: false,
				interpolationMethod: 'piecewise-linear',
				wholesaleTiers: [
					{ x: 300, y: 50_000 },
					{ x: 1200, y: 46_500 }
				],
				demandMode: 'fixed',
				demandModelType: 'linear',
				demandSamples: [
					{ x: 60_000, y: 1_120 },
					{ x: 68_000, y: 980 },
					{ x: 78_000, y: 800 }
				]
			}
		],
		costItems: [
			{
				id: 'mm-c1',
				code: 'PC101',
				name: 'Phí giao nhận & bốc xếp mỗi chuyến nhập hàng',
				group: 'A',
				basis: 'per_order',
				amount: 550_000,
				scaleWithOperation: false,
				active: true
			},
			{
				id: 'mm-c2',
				code: 'PC102',
				name: 'Túi sinh học & bao bì đóng gói tại quầy',
				group: 'B',
				basis: 'per_unit',
				amount: 1_400,
				scaleWithOperation: false,
				active: true
			},
			{
				id: 'mm-c3',
				code: 'PC103',
				name: 'Điện tủ mát & bảo quản hàng tồn kho',
				group: 'B',
				basis: 'per_inventory',
				amount: 2_600,
				scaleWithOperation: false,
				active: true
			},
			{
				id: 'mm-c4',
				code: 'PC104',
				name: 'Hao hụt hàng cận date & thực phẩm tươi',
				group: 'B',
				basis: 'percent_cogs',
				amount: 2.2,
				scaleWithOperation: false,
				active: true
			},
			{
				id: 'mm-c5',
				code: 'PC105',
				name: 'Thuê mặt bằng siêu thị mini 90m²',
				group: 'C',
				basis: 'fixed',
				amount: 24_000_000,
				scaleWithOperation: true,
				active: true
			},
			{
				id: 'mm-c6',
				code: 'PC106',
				name: 'Lương nhân sự 2 ca (4 nhân viên)',
				group: 'C',
				basis: 'fixed',
				amount: 26_000_000,
				scaleWithOperation: true,
				active: true
			},
			{
				id: 'mm-c7',
				code: 'PC107',
				name: 'Điện điều hòa, máy quét mã vạch & POS',
				group: 'C',
				basis: 'fixed',
				amount: 7_200_000,
				scaleWithOperation: true,
				active: true
			},
			{
				id: 'mm-c8',
				code: 'PC108',
				name: 'Phí QR / quẹt thẻ POS',
				group: 'C',
				basis: 'percent_revenue',
				amount: 0.7,
				scaleWithOperation: false,
				active: true
			},
			{
				id: 'mm-c9',
				code: 'PC109',
				name: 'Quản lý chung, tờ rơi & khuyến mãi khu dân cư',
				group: 'D',
				basis: 'fixed',
				amount: 5_500_000,
				scaleWithOperation: true,
				active: true
			},
			{
				id: 'mm-c10',
				code: 'PC110',
				name: 'Thuế khoán & dự phòng thất thoát',
				group: 'D',
				basis: 'percent_revenue',
				amount: 2.2,
				scaleWithOperation: false,
				active: true
			}
		],
		adjustments: {
			enabled: true,
			importCycleDays: 5,
			batchQuantity: 600,
			operationScale: 1.0
		},
		uncertainty: {
			pricePercent: 3,
			quantityPercent: 10,
			purchaseCostPercent: 4,
			fixedCostPercent: 5
		},
		solverTolerance: 1e-4
	},
	{
		id: 'preset-ecommerce',
		name: 'Gian hàng Sàn TMĐT',
		businessType: 'ecommerce',
		description:
			'Bán đa kênh Shopee / TikTok Shop — phí sàn, voucher, ads và hoàn đơn chiếm tỷ trọng cao.',
		selectedProductId: 'ec-sp1',
		products: [
			{
				id: 'ec-sp1',
				sku: 'TECH-01',
				name: 'Tai nghe Bluetooth ANC chống ồn',
				category: 'Âm thanh',
				active: true,
				price: 289_000,
				unitCost: 132_000,
				expectedQuantity: 420,
				useTieredWholesale: true,
				interpolationMethod: 'cubic-spline',
				wholesaleTiers: [
					{ x: 100, y: 146_000 },
					{ x: 300, y: 135_000 },
					{ x: 600, y: 124_000 },
					{ x: 1200, y: 116_000 }
				],
				demandMode: 'fitted',
				demandModelType: 'exponential',
				demandSamples: [
					{ x: 229_000, y: 690 },
					{ x: 259_000, y: 535 },
					{ x: 289_000, y: 420 },
					{ x: 329_000, y: 295 },
					{ x: 379_000, y: 190 }
				]
			},
			{
				id: 'ec-sp2',
				sku: 'TECH-02',
				name: 'Sạc nhanh GaN 65W 3 cổng',
				category: 'Củ cáp sạc',
				active: true,
				price: 215_000,
				unitCost: 98_000,
				expectedQuantity: 350,
				useTieredWholesale: false,
				interpolationMethod: 'piecewise-linear',
				wholesaleTiers: [
					{ x: 100, y: 104_000 },
					{ x: 500, y: 92_000 }
				],
				demandMode: 'fixed',
				demandModelType: 'linear',
				demandSamples: [
					{ x: 185_000, y: 420 },
					{ x: 215_000, y: 350 },
					{ x: 249_000, y: 270 }
				]
			},
			{
				id: 'ec-sp3',
				sku: 'TECH-03',
				name: 'Giá đỡ laptop nhôm gấp gọn',
				category: 'Phụ kiện bàn làm việc',
				active: true,
				price: 139_000,
				unitCost: 54_000,
				expectedQuantity: 310,
				useTieredWholesale: false,
				interpolationMethod: 'piecewise-linear',
				wholesaleTiers: [
					{ x: 100, y: 58_000 },
					{ x: 500, y: 49_000 }
				],
				demandMode: 'fixed',
				demandModelType: 'linear',
				demandSamples: [
					{ x: 115_000, y: 390 },
					{ x: 139_000, y: 310 },
					{ x: 165_000, y: 230 }
				]
			}
		],
		costItems: [
			{
				id: 'ec-c1',
				code: 'PC201',
				name: 'Cước nhập khẩu chính ngạch / vận chuyển lô',
				group: 'A',
				basis: 'per_order',
				amount: 2_200_000,
				scaleWithOperation: false,
				active: true
			},
			{
				id: 'ec-c2',
				code: 'PC202',
				name: 'Hộp carton, xốp chống sốc & in vận đơn',
				group: 'B',
				basis: 'per_unit',
				amount: 11_500,
				scaleWithOperation: false,
				active: true
			},
			{
				id: 'ec-c3',
				code: 'PC203',
				name: 'Thuê kho đóng hàng & lưu trữ tồn kho',
				group: 'B',
				basis: 'fixed',
				amount: 6_500_000,
				scaleWithOperation: true,
				active: true
			},
			{
				id: 'ec-c4',
				code: 'PC204',
				name: 'Bảo hành đổi mới & lỗi vận chuyển',
				group: 'B',
				basis: 'percent_cogs',
				amount: 1.8,
				scaleWithOperation: false,
				active: true
			},
			{
				id: 'ec-c5',
				code: 'PC205',
				name: 'Nhân sự đóng gói, CSKH & livestream (3 người)',
				group: 'C',
				basis: 'fixed',
				amount: 21_000_000,
				scaleWithOperation: true,
				active: true
			},
			{
				id: 'ec-c6',
				code: 'PC206',
				name: 'Phí sàn Shopee/TikTok, Freeship Xtra & thanh toán',
				group: 'C',
				basis: 'percent_revenue',
				amount: 12.5,
				scaleWithOperation: false,
				active: true
			},
			{
				id: 'ec-c7',
				code: 'PC207',
				name: 'Ngân sách Ads nội sàn & booking KOC',
				group: 'D',
				basis: 'fixed',
				amount: 18_500_000,
				scaleWithOperation: true,
				active: true
			},
			{
				id: 'ec-c8',
				code: 'PC208',
				name: 'Dự phòng bom hàng, hoàn đơn & thuế TMĐT',
				group: 'D',
				basis: 'percent_revenue',
				amount: 5.5,
				scaleWithOperation: false,
				active: true
			}
		],
		adjustments: {
			enabled: true,
			importCycleDays: 10,
			batchQuantity: 450,
			operationScale: 1.0
		},
		uncertainty: {
			pricePercent: 6,
			quantityPercent: 15,
			purchaseCostPercent: 5,
			fixedCostPercent: 8
		},
		solverTolerance: 1e-4
	}
];

export function clonePreset(id: string): FinancialScenarioInput {
	const found = PRESET_SCENARIOS.find((p) => p.id === id) ?? PRESET_SCENARIOS[0];
	return clonePlain(found);
}

/**
 * Tạo một sản phẩm mới với mã SKU tự sinh (pure TS factory).
 */
export function createProductItem(
	existingCount: number,
	draft?: Partial<Pick<ProductItem, 'sku' | 'name' | 'category' | 'price' | 'unitCost' | 'expectedQuantity'>>
): ProductItem {
	const nextNum = String(existingCount + 1).padStart(3, '0');
	const price = draft?.price ?? 250_000;
	const unitCost = draft?.unitCost ?? Math.round(price * 0.55);
	const qty = draft?.expectedQuantity ?? 100;

	return {
		id: `sp-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
		sku: draft?.sku?.trim() || `SP-${nextNum}`,
		name: draft?.name?.trim() || `Sản phẩm mới ${nextNum}`,
		category: draft?.category?.trim() || 'Chung',
		active: true,
		price,
		unitCost,
		expectedQuantity: qty,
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

/**
 * Tạo một phiếu chi mới cho Sổ quỹ với mã phiếu tự sinh (pure TS factory).
 */
export function createCostLedgerItem(
	existingCount: number,
	draft: {
		name: string;
		group: CostGroupCode;
		basis: CostBasisType;
		amount: number;
		scaleWithOperation?: boolean;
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
		note: draft.note?.trim() || undefined
	};
}
