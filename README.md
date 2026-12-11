# Cân Bằng Tài Chính Doanh Nghiệp (SvelteKit + shadcn-svelte)

Ứng dụng web chạy **100% ở local** (không cần backend/server database) hỗ trợ doanh nghiệp thương mại tính toán **cán cân lợi nhuận** ($P = R - C$), tìm **điểm cân bằng tài chính** ($P = 0$) và ước lượng tác động qua lại giữa giá bán, sản lượng và chi phí vận hành bằng các thuật toán **Phương pháp tính**.

## Kiến trúc chia module

Toàn bộ logic toán học và nghiệp vụ được tách thành các module TypeScript độc lập, file `.svelte` chỉ import và hiển thị:

```text
src/lib/
├── math/                  # Tầng 1: Thuần Phương pháp tính (độc lập UI & nghiệp vụ)
│   ├── linear-algebra.ts  # Khử Gauss có chọn phần tử trụ cột (Ax = b)
│   ├── root-finding.ts    # Chia đôi (Bisection), Dây cung (Secant), Newton-Raphson
│   ├── regression.ts      # Bình phương tối thiểu (Tuyến tính, Đa thức, Lũy thừa, Mũ)
│   ├── interpolation.ts   # Natural Cubic Spline (app luôn dùng) + LOO; Tuyến tính, Newton để đối chiếu
│   ├── calculus.ts        # Đạo hàm số, Tích phân Simpson, Tìm cực trị Golden Section
│   └── error-analysis.ts  # Lý thuyết sai số & Sai số truyền lan (Worst-case, RSS)
│
├── finance/               # Tầng 2: Mô hình tài chính thương mại (chỉ import #lib/math)
│   ├── demand-model.ts    # Spline từ mốc: x = D(p), R(p) = p·D(p); dùng chung cho c(Q)
│   ├── cost-model.ts      # Tổng chi phí 4 nhóm A, B, C, D + điều chỉnh T, Q, S
│   ├── balance-engine.ts  # Tính cán cân, điểm hòa vốn x*, khoảng giá [p_min, p_max], độ nhạy
│   ├── chart-data.ts      # Tính toán tọa độ & đường cong SVG cho biểu đồ
│   ├── presets.ts         # 3 mô hình mẫu (Bán lẻ, Siêu thị mini, Sàn TMĐT)
│   └── formatters.ts      # Định dạng tiền tệ VND và ký hiệu khoa học
│
├── storage/
│   └── scenarios.ts       # Lưu/tải kịch bản localStorage + xuất/nhập JSON
│
└── components/            # Tầng 3: Giao diện Svelte + shadcn-svelte (chỉ import TS)
```

## Chạy ở local

```bash
npm install
npm run dev
```

## Kiểm thử & kiểm tra kiểu

```bash
npm test        # Chạy Vitest cho các module math & finance
npm run check   # Chạy svelte-check + TypeScript strict
npm run build   # Build production
```
