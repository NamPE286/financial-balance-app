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
		title: 'Tổng quan',
		subtitle: 'Thiết lập cửa hàng, dùng dữ liệu mẫu hoặc mở các phân hệ nhập liệu',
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
		subtitle: 'Nhập thông tin sản phẩm, phiếu nhập, chi phí riêng, khảo sát giá và bảng giá sỉ',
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
		subtitle: 'Nhập tồn đầu kỳ, chính sách nhập hàng từng sản phẩm và phiếu nhập kho',
		group: 'operations',
		showInSidebar: true
	},
	{
		id: 'reports',
		label: 'Báo cáo tài chính',
		title: 'Báo cáo tài chính',
		subtitle: 'Tính toán cán cân lợi nhuận P = R - C, điểm hòa vốn, dự báo tồn kho và chi tiết Phương pháp tính',
		group: 'reports',
		showInSidebar: true
	}
];
