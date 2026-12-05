# HƯỚNG DẪN DEMO ỨNG DỤNG & TRÌNH DIỄN CÁC PHƯƠNG PHÁP TÍNH

Tài liệu này hướng dẫn từng bước trình bày demo ứng dụng **FinBalance — Cân Bằng Tài Chính Doanh Nghiệp** (thời lượng đề xuất: **5–7 phút**) để thể hiện rõ cả **tính thực tế nghiệp vụ quản lý bán hàng** lẫn **đầy đủ 6 nhóm thuật toán môn Phương pháp tính**.

---

## 0. Tóm tắt bản đồ: Phương pháp tính nằm ở đâu trong ứng dụng?

| # | Kiến thức Phương pháp tính | Module TypeScript cài đặt | Nơi trình diễn trực tiếp trên giao diện |
|---|---|---|---|
| 1 | **Khử Gauss chọn phần tử trụ cột** ($Ax = b$) | `src/lib/math/linear-algebra.ts` | Lõi giải hệ phương trình chuẩn (Normal Equations) cho Bình phương tối thiểu và hệ 3 đường chéo của Natural Cubic Spline. |
| 2 | **Bình phương tối thiểu (Least Squares)** | `src/lib/math/regression.ts` | (a) **Thông tin SP → Tab 4 (Phân tích)**: Khớp hàm cầu $D(p)$ (Lũy thừa / Tuyến tính / Hàm mũ) kèm $R^2$, RMSE; (b) Hồi quy tuyến tính chuỗi 12–15 phiếu nhập kho để **dự báo đơn giá nhập lô kế tiếp**. |
| 3 | **Nội suy (Cubic Spline, Newton, Tuyến tính)** | `src/lib/math/interpolation.ts` | **Thông tin SP → Tab 4 (Phân tích)**: Bật mục *Nội suy bảng giá chiết khấu nhập sỉ* và đổi qua lại giữa Cubic Spline / Tuyến tính / Newton. |
| 4 | **Giải phương trình phi tuyến $f(x) = 0$** (Chia đôi · Dây cung · Newton–Raphson) | `src/lib/math/root-finding.ts` | (a) **Báo cáo tài chính → Tab 4 (Chi tiết Phương pháp tính)**: So sánh tốc độ hội tụ & xem bảng từng bước lặp cho điểm hòa vốn $P(X) = 0$; (b) **Thông tin SP → Tab 4**: Giải nghiệm ngưỡng giá hòa vốn $P(p) = 0$. |
| 5 | **Đạo hàm số & Tìm cực trị (Golden Section Search)** | `src/lib/math/calculus.ts` | (a) **Báo cáo tài chính**: Tính lợi nhuận biên $dP/dx$, chi phí biên $dC/dx$ và độ nhạy ±10%; (b) **Thông tin SP → Tab 4**: Tìm mức giá bán tối ưu $p^*$ cực đại hóa lợi nhuận $P(p)$. |
| 6 | **Lý thuyết sai số & Sai số truyền lan** | `src/lib/math/error-analysis.ts` & `src/lib/finance/uncertainty-model.ts` | **Thông tin SP → Tab 4** và **Báo cáo tài chính → Tab 4**: Tự động tính biên độ sai số ($\Delta p_i\%, \Delta x_i\%, \Delta c_i\%$) từ CV phiếu nhập & RMSE hàm cầu, rồi truyền lan ra vùng lợi nhuận $P \pm \Delta P$ (Worst-case & RSS). |

---

## 1. Kịch bản Demo trực tiếp (5 bước — 5 đến 7 phút)

### Bước 1: Mở đầu từ trạng thái trống & Nạp dữ liệu mẫu Prefill (~45 giây)
1. Mở ứng dụng (mặc định đang ở **chế độ dữ liệu trống** tại trang **Tổng quan**).
2. Giới thiệu nhanh: *"Ứng dụng chạy 100% ở local, tách hoàn toàn tầng tính toán TypeScript (`src/lib/math` & `src/lib/finance`) khỏi giao diện Svelte. Dữ liệu khởi tạo trống để demo nhập mới hoặc nạp bộ dữ liệu mẫu lớn."*
3. Bấm nút **Prefill dữ liệu này** ở thẻ **Cửa hàng bán lẻ thời trang** (tự động nạp **5 sản phẩm**, **64 lượt nhập kho**, **66 giao dịch sổ quỹ**).

### Bước 2: Trình bày 3 màn hình thuần nhập liệu giống phần mềm bán hàng (~1 phút)
1. Mở **Danh sách sản phẩm**: Cho thấy 5 mặt hàng (`SM-001` đến `PK-005`), thao tác tìm kiếm/lọc danh mục, nút **+ Thêm sản phẩm** — nhấn mạnh trang này *chỉ để nhập liệu*, không lẫn analytics.
2. Mở **Kho & Nhập hàng**:
   - Cho thấy tồn kho đầu kỳ và **64 phiếu nhập kho** (có phân trang 15 phiếu/trang và lọc theo sản phẩm).
   - Bấm nút **`T, Q, S`** trên một dòng sản phẩm (ví dụ `SM-001`) để mở **menu điều chỉnh yếu tố `T, Q, S` riêng cho từng sản phẩm** ngay trong bảng Kho.
3. Mở **Sổ quỹ & Chi phí**:
   - Cho thấy **66 giao dịch phiếu chi** chia rõ 4 nhóm A, B, C, D (có phân trang, lọc theo nhóm & cách tính, và cột **Phạm vi** cho phép gắn khoản chi cho *Toàn cửa hàng* hoặc *gắn riêng 1 sản phẩm*).

### Bước 3: Mở Trang Thông tin sản phẩm & Trình diễn Phương pháp tính cấp sản phẩm (~2 phút)
1. Từ **Danh sách sản phẩm**, bấm vào tên **`Áo sơ mi Oxford nam cao cấp` (`SM-001`)** để mở trang **Thông tin chi tiết sản phẩm**.
2. Lướt nhanh 3 tab nghiệp vụ:
   - **Tab 1 — Thông tin & Số liệu**: Xem doanh thu $R_i$, giá vốn COGS, chi phí riêng, đóng góp ròng và hòa vốn phân bổ $x_i^*$.
   - **Tab 2 — Kho & Nhập kho**: Xem 14 lượt nhập hàng (`PN001`–`PN014`), tồn đầu + tổng nhập, dự báo tồn cuối kỳ, ngày đủ hàng và giá vốn bình quân gia quyền.
   - **Tab 3 — Chi phí sản phẩm**: Xem các phiếu chi gắn riêng (8 đợt Facebook Ads riêng cho áo sơ mi Oxford, đồng bộ 2 chiều với Sổ quỹ).
3. Chuyển sang **Tab 4 — Phân tích (Phương pháp tính)** — **điểm nhấn thuyết trình**:
   - **Mục 1 (Bình phương tối thiểu trên chuỗi phiếu nhập)**: Chỉ ra hệ thống hồi quy 14 lượt nhập để dự báo đơn giá nhập lô kế tiếp (xu hướng tăng `+900 ₫/lượt`).
   - **Mục 2 (Bình phương tối thiểu khớp hàm cầu $D(p)$)**: Đổi thử giữa *Lũy thừa* / *Tuyến tính* / *Hàm mũ*, chỉ vào phương trình $D(p)$ và $R^2 > 99\%$, RMSE.
   - **Mục 3 (Nội suy chiết khấu nhập sỉ)**: Bật công tắc nội suy và thử chuyển giữa *Cubic Spline* / *Tuyến tính* / *Newton* để thấy đơn giá vốn cập nhật mượt theo bậc số lượng.
   - **Mục 4 (Golden Section Search + Giải PT phi tuyến $P(p) = 0$)**: Chỉ vào biểu đồ $P(p)$ & $D(p)$, khoảng giá hòa vốn $[p_{\min}, p_{\max}]$, bảng so sánh tốc độ hội tụ (Chia đôi vs Dây cung vs Newton–Raphson) và bấm nút **Áp dụng $p^*$** để thấy lợi nhuận tăng ngay lên cực đại.
   - **Mục 5 (Biên độ sai số tự tính)**: Giải thích hệ thống tự suy ra $\Delta p_i\%, \Delta x_i\%, \Delta c_i\%$ từ CV của 14 lượt nhập và RMSE hàm cầu, không cần nhập tay.

### Bước 4: Mở Trang Báo cáo tài chính & Kiểm chứng Phương pháp tính toàn cửa hàng (~2 phút)
1. Bấm **Báo cáo tài chính** trên Fixed Sidebar (cuộn trang để thấy Sidebar cố định mượt mà).
2. Chỉ ra 4 thẻ KPI tổng hợp toàn cửa hàng (Doanh thu $R$, Tổng chi phí $C$, Cán cân lợi nhuận $P$, Điểm hòa vốn đa sản phẩm $X^*$), **Cảnh báo kho thiếu hàng** (`QA-002` hụt hàng so với sản lượng dự kiến) và thanh tiến độ hòa vốn.
3. Đi nhanh qua 4 tab Báo cáo:
   - **Tab 1 — Cán cân & Hiệu quả SP**: Biểu đồ $R(X), C(X), P(X)$ cắt nhau tại $X^*$ và bảng hòa vốn phân bổ $x_i^*$ cho cả 5 sản phẩm.
   - **Tab 2 — Tổng hợp Chi phí & Độ nhạy**: Cơ cấu 4 nhóm A–D, biểu đồ Tornado ±10% (chỉ ra yếu tố tác động mạnh nhất) và bảng kết xuất chi tiết 66 phiếu chi + `AUTO-COGS`.
   - **Tab 3 — Dự báo Kho & Giá nhập**: Bảng tổng hợp tồn cuối kỳ, số ngày đủ hàng, giá vốn BQ và dự báo giá lô tới cho cả 5 mặt hàng.
   - **Tab 4 — Chi tiết Phương pháp tính** (**chốt điểm môn học**):
     - Chỉ vào **Bảng so sánh tốc độ hội tụ** cho $P(X) = 0$: **Chia đôi (~16 bước)** vs **Dây cung (~3 bước)** vs **Newton–Raphson (~2 bước)** đều hội tụ về cùng 1 nghiệm $X^*$ với sai số $< 10^{-4}$.
     - Bấm chuyển qua lại nút **Chia đôi / Dây cung / Newton** để mở **Bảng lịch sử từng bước lặp (Iteration Trace)** trực quan từng bước $k, x_k, P(x_k), |\Delta x|$.
     - Chỉ vào **Bảng biên độ sai số tự động tính cho cả 5 sản phẩm** và **Bảng phân rã sai số truyền lan** (Worst-case vs RSS).

### Bước 5: Chốt Demo (Kiến trúc & Kiểm thử) (~30 giây)
- Nhấn mạnh toàn bộ thuật toán cài đặt thuần TypeScript không phụ thuộc thư viện toán bên ngoài (`src/lib/math/`), có bộ **15 unit test Vitest** kiểm chứng sai số giải tích ($P(X^*) \approx 0$, nghiệm khớp $\sqrt{2}$, $R^2 = 1$, Khử Gauss, Spline, sai số truyền lan).

---

## 2. Gợi ý câu hỏi hội đồng có thể hỏi & cách trả lời nhanh

- **Hỏi**: *Với 5 sản phẩm, phương trình hòa vốn $\sum p_i x_i - C(x_1,\dots,x_5) = 0$ có vô số nghiệm, ứng dụng giải thế nào?*
  - **Trả lời**: Cố định cơ cấu tỷ trọng bán hàng $w_i = x_i / \sum x_k$, đặt $x_i(X) = w_i X$ để đưa về phương trình phi tuyến 1 ẩn $P(X) = 0$. Sau khi tìm được tổng sản lượng hòa vốn $X^*$ bằng Chia đôi / Dây cung / Newton–Raphson, phân bổ ngược $x_i^* = w_i X^*$.
- **Hỏi**: *Tại sao giữ cả 3 thuật toán Chia đôi, Dây cung và Newton–Raphson?*
  - **Trả lời**: Chia đôi đảm bảo hội tụ toàn cục khi đã có khoảng đổi dấu $[a, b]$ (fallback an toàn khi hàm chi phí gãy khúc/phi tuyến mạnh); Newton–Raphson (kết hợp đạo hàm số sai phân trung tâm) và Dây cung hội tụ siêu tuyến tính / bậc 2 chỉ sau 2–3 bước lặp. Chạy song song cho phép kiểm chứng chéo nghiệm và trình bày trực quan tốc độ hội tụ.
- **Hỏi**: *Biên độ sai số đầu vào lấy từ đâu để tránh cảm tính?*
  - **Trả lời**: Tự động ước lượng từ dữ liệu thực của từng sản phẩm: hệ số biến thiên ($CV = \sigma/\mu$) của đơn giá qua các phiếu nhập kho cho $\Delta c_i\%$, sai số khớp chuẩn hóa $\text{RMSE}/x_i$ của hồi quy hàm cầu $D_i(p_i)$ cho $\Delta x_i\%$, và độ phân tán dải giá khảo sát cho $\Delta p_i\%$.
