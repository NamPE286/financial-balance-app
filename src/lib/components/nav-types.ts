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
		label: 'Sản phẩm & Giá bán',
		title: 'Sản phẩm & Chính sách giá bán',
		subtitle: 'Thiết lập giá bán p, sản lượng x và ước lượng đường cầu x = D(p) theo dữ liệu khảo sát',
		group: 'business'
	},
	{
		id: 'costs',
		label: 'Sổ chi phí (A–D)',
		title: 'Sổ quản lý chi phí vận hành (A–D)',
		subtitle: 'Quản lý giá vốn nhập hàng, bảng chiết khấu nội suy, logistics, điểm bán và rủi ro',
		group: 'business'
	},
	{
		id: 'inventory',
		label: 'Kho & Điều chỉnh',
		title: 'Kho hàng & Tham số điều chỉnh (T, Q, S)',
		subtitle: 'Cấu hình chu kỳ nhập hàng T, lô nhập Q, quy mô điểm bán S và biên độ sai số dự báo',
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
