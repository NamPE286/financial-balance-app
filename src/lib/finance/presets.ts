import { clonePlain } from './clone';
import type { FinancialScenarioInput } from './types';

/**
 * 3 kịch bản mẫu thực tế theo đúng các mô hình doanh nghiệp thương mại nêu trong tài liệu:
 * 1. Cửa hàng bán lẻ (Thời trang / Phụ kiện)
 * 2. Siêu thị mini (Hàng tiêu dùng nhanh FMCG)
 * 3. Gian hàng Sàn thương mại điện tử (Shopee / TikTok Shop)
 */
export const PRESET_SCENARIOS: FinancialScenarioInput[] = [
	{
		id: 'preset-retail',
		name: 'Cửa hàng bán lẻ thời trang',
		businessType: 'retail',
		description:
			'Cửa hàng mặt phố bán lẻ sản phẩm chủ lực, có chiết khấu nhập sỉ theo lô và hàm cầu theo giá.',
		product: {
			productName: 'Áo sơ mi / Sản phẩm chủ lực',
			price: 320_000,
			expectedQuantity: 420,
			demandMode: 'fitted',
			demandModelType: 'power',
			demandSamples: [
				{ x: 240_000, y: 640 },
				{ x: 280_000, y: 510 },
				{ x: 320_000, y: 420 },
				{ x: 370_000, y: 330 },
				{ x: 430_000, y: 245 }
			]
		},
		costA: {
			unitPurchaseCost: 165_000,
			useTieredWholesale: true,
			interpolationMethod: 'cubic-spline',
			wholesaleTiers: [
				{ x: 100, y: 185_000 },
				{ x: 300, y: 168_000 },
				{ x: 600, y: 152_000 },
				{ x: 1000, y: 142_000 }
			],
			orderProcessingCost: 1_200_000
		},
		costB: {
			shippingCostPerUnit: 8_000,
			storageCostPerUnit: 6_500,
			spoilageRatePercent: 1.5,
			warehouseFixedCost: 4_000_000
		},
		costC: {
			rentCost: 18_000_000,
			staffCost: 16_000_000,
			utilitiesCost: 3_500_000,
			platformFeePercent: 1.5
		},
		costD: {
			managementCost: 7_000_000,
			financialInterestCost: 2_200_000,
			riskReservePercent: 2.0,
			taxPercent: 1.5
		},
		adjustments: {
			enabled: true,
			importCycleDays: 15,
			batchQuantity: 220,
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
			'Biên lợi nhuận mỏng, sản lượng lớn, chu kỳ nhập hàng ngắn (T = 5 ngày) và cần kiểm soát hao hụt.',
		product: {
			productName: 'Giỏ hàng tiêu dùng bình quân',
			price: 115_000,
			expectedQuantity: 2_400,
			demandMode: 'fitted',
			demandModelType: 'linear',
			demandSamples: [
				{ x: 95_000, y: 2_950 },
				{ x: 105_000, y: 2_680 },
				{ x: 115_000, y: 2_400 },
				{ x: 125_000, y: 2_050 },
				{ x: 140_000, y: 1_550 }
			]
		},
		costA: {
			unitPurchaseCost: 82_000,
			useTieredWholesale: true,
			interpolationMethod: 'piecewise-linear',
			wholesaleTiers: [
				{ x: 500, y: 88_000 },
				{ x: 1500, y: 84_000 },
				{ x: 2500, y: 81_000 },
				{ x: 4000, y: 78_500 }
			],
			orderProcessingCost: 650_000
		},
		costB: {
			shippingCostPerUnit: 2_500,
			storageCostPerUnit: 3_200,
			spoilageRatePercent: 2.8,
			warehouseFixedCost: 5_500_000
		},
		costC: {
			rentCost: 24_000_000,
			staffCost: 22_000_000,
			utilitiesCost: 6_500_000,
			platformFeePercent: 0.8
		},
		costD: {
			managementCost: 6_000_000,
			financialInterestCost: 3_000_000,
			riskReservePercent: 1.2,
			taxPercent: 1.5
		},
		adjustments: {
			enabled: true,
			importCycleDays: 5,
			batchQuantity: 450,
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
			'Chi phí mặt bằng thấp nhưng phí sàn, quảng cáo và rủi ro hoàn đơn chiếm tỷ trọng lớn.',
		product: {
			productName: 'Phụ kiện công nghệ (combo)',
			price: 210_000,
			expectedQuantity: 950,
			demandMode: 'fitted',
			demandModelType: 'exponential',
			demandSamples: [
				{ x: 165_000, y: 1_520 },
				{ x: 185_000, y: 1_210 },
				{ x: 210_000, y: 950 },
				{ x: 245_000, y: 650 },
				{ x: 280_000, y: 440 }
			]
		},
		costA: {
			unitPurchaseCost: 98_000,
			useTieredWholesale: true,
			interpolationMethod: 'cubic-spline',
			wholesaleTiers: [
				{ x: 200, y: 112_000 },
				{ x: 500, y: 102_000 },
				{ x: 1000, y: 94_000 },
				{ x: 2000, y: 88_000 }
			],
			orderProcessingCost: 1_500_000
		},
		costB: {
			shippingCostPerUnit: 14_000,
			storageCostPerUnit: 4_000,
			spoilageRatePercent: 1.0,
			warehouseFixedCost: 4_500_000
		},
		costC: {
			rentCost: 5_000_000,
			staffCost: 14_000_000,
			utilitiesCost: 2_500_000,
			platformFeePercent: 11.5
		},
		costD: {
			managementCost: 15_000_000,
			financialInterestCost: 1_500_000,
			riskReservePercent: 4.5,
			taxPercent: 1.5
		},
		adjustments: {
			enabled: true,
			importCycleDays: 10,
			batchQuantity: 350,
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
