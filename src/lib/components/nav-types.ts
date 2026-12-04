export type AppSection =
	| 'overview'
	| 'products'
	| 'costs'
	| 'inventory'
	| 'reports'
	| 'algorithms';

export interface SectionMeta {
	id: AppSection;
	label: string;
	title: string;
	subtitle: string;
	group: 'business' | 'analytics';
}

export const APP_SECTIONS: SectionMeta[] = [
	{
		id: 'overview',
		label: 'Tổng quan',
		title: 'Tổng quan kinh doanh',
		subtitle: 'Theo dõi cán cân doanh thu — chi phí, điểm hòa vốn và giả lập nhanh trong tháng',
		group: 'business'
	},
	{
		id: 'products',
		label: 'Danh sách sản phẩm',
		title: 'Danh sách sản phẩm & Giá bán',
		subtitle: 'Quản lý danh mục nhiều sản phẩm, giá bán pᵢ, giá vốn cᵢ, hàm cầu Dᵢ(pᵢ) và chiết khấu nội suy',
		group: 'business'
	},
	{
		id: 'costs',
		label: 'Sổ quỹ & Chi phí',
		title: 'Sổ quỹ & Quản lý chi phí (A–D)',
		subtitle: 'Theo dõi dòng thu — chi, tạo phiếu chi mới theo 4 nhóm A, B, C, D và kiểm soát tỷ trọng chi phí',
		group: 'business'
	},
	{
		id: 'inventory',
		label: 'Kho & Nhập hàng',
		title: 'Kho hàng, Lượt nhập & Điều chỉnh (T, Q, S)',
		subtitle: 'Dự báo tồn kho cuối kỳ, cảnh báo thiếu hàng theo từng SP, tổng hợp phiếu nhập và tham số điều chỉnh',
		group: 'business'
	},
	{
		id: 'reports',
		label: 'Báo cáo & Độ nhạy',
		title: 'Báo cáo cơ cấu chi phí & Độ nhạy',
		subtitle: 'Phân tích tỷ trọng chi phí A–D, mức tác động ±10% và vùng dao động lợi nhuận',
		group: 'analytics'
	},
	{
		id: 'algorithms',
		label: 'Phương pháp tính',
		title: 'Chi tiết thuật toán Phương pháp tính',
		subtitle: 'Kiểm chứng hội tụ Chia đôi · Dây cung · Newton–Raphson, Bình phương tối thiểu và sai số',
		group: 'analytics'
	}
];
