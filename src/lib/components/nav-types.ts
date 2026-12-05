export type AppSection =
	| 'overview'
	| 'products'
	| 'product-detail'
	| 'costs'
	| 'inventory'
	| 'reports';

export interface SectionMeta {
	id: AppSection;
	label: string;
	title: string;
	subtitle: string;
	group: 'operations' | 'reports';
	/** Ẩn khỏi menu Sidebar nếu là trang con mở từ danh sách */
	showInSidebar: boolean;
}

export const APP_SECTIONS: SectionMeta[] = [
	{
		id: 'overview',
		label: 'Tổng quan',
		title: 'Tổng quan & Khởi tạo dữ liệu',
		subtitle: 'Thiết lập kịch bản kinh doanh, nạp nhanh dữ liệu mẫu (Prefill) hoặc mở các phân hệ nhập liệu',
		group: 'operations',
		showInSidebar: true
	},
	{
		id: 'products',
		label: 'Danh sách sản phẩm',
		title: 'Danh sách sản phẩm',
		subtitle: 'Nhập và quản lý danh mục sản phẩm — bấm vào sản phẩm để mở trang thông tin chi tiết',
		group: 'operations',
		showInSidebar: true
	},
	{
		id: 'product-detail',
		label: 'Thông tin sản phẩm',
		title: 'Thông tin chi tiết sản phẩm',
		subtitle: 'Xem số liệu sản phẩm, quản lý kho & nhập kho, chi phí riêng và phân tích Phương pháp tính',
		group: 'operations',
		showInSidebar: false
	},
	{
		id: 'costs',
		label: 'Sổ quỹ & Chi phí',
		title: 'Sổ quỹ & Nhập phiếu chi (A–D)',
		subtitle: 'Quản lý danh sách phiếu chi vận hành theo 4 nhóm A, B, C, D (chung cửa hàng hoặc gắn sản phẩm)',
		group: 'operations',
		showInSidebar: true
	},
	{
		id: 'inventory',
		label: 'Kho & Nhập hàng',
		title: 'Quản lý Kho & Phiếu nhập hàng',
		subtitle: 'Nhập tồn kho đầu kỳ, cấu hình T/Q/S trong menu từng sản phẩm và quản lý phiếu nhập kho',
		group: 'operations',
		showInSidebar: true
	},
	{
		id: 'reports',
		label: 'Báo cáo tài chính',
		title: 'Báo cáo & Phân tích Cân bằng tài chính',
		subtitle: 'Tính toán cán cân lợi nhuận P = R - C, điểm hòa vốn, dự báo tồn kho và chi tiết Phương pháp tính',
		group: 'reports',
		showInSidebar: true
	}
];
