# HANDOFF TINH CHỈNH TÀI LIỆU DỰ ÁN — CÂN BẰNG TÀI CHÍNH CHO DOANH NGHIỆP

- **Người gửi**: Đội phát triển ứng dụng (Engineering / Modeling)
- **Người nhận**: Đội biên soạn tài liệu bài toán (Product / Documentation)
- **Tài liệu gốc đối chiếu**: *Tài liệu dự án Cân bằng tài chính cho doanh nghiệp — XÁC ĐỊNH BÀI TOÁN* (2 trang)
- **Mục đích**: Báo cáo các điểm còn thiếu hoặc chưa khớp giữa tài liệu hiện tại với bài toán thực tế trên ứng dụng (đa sản phẩm, sổ quỹ nhiều khoản chi, tồn kho & nhiều lượt nhập hàng cho từng sản phẩm, và lõi Phương pháp tính) để bên viết tài liệu cập nhật đồng bộ.

---

## 1. Tóm tắt các khoảng trống cần bổ sung trong tài liệu

| # | Hạng mục | Thực trạng trong tài liệu hiện tại | Đề xuất tinh chỉnh trong tài liệu |
|---|---|---|---|
| 1 | **Mô hình đa sản phẩm ($i = 1 \dots n$)** | Nhóm Input 1 ghi *"Giá bán từng loại sản phẩm (p)"*, nhưng phần Mô hình toán học cuối trang 2 vẫn viết đơn biến $R = p \cdot x$. Chưa định nghĩa điểm hòa vốn cho nhiều mặt hàng. | Cập nhật công thức thành $R = \sum_{i=1}^n p_i x_i$ và bổ sung giả thiết **cơ cấu tỷ trọng bán hàng** $w_i = x_i / X$ để quy bài toán tìm điểm hòa vốn về 1 ẩn tổng sản lượng $X^*$ ($P(X^*) = 0$), từ đó suy ra sản lượng hòa vốn phân bổ từng sản phẩm $x_i^* = w_i X^*$. |
| 2 | **Tồn kho đầu kỳ & Các lượt nhập hàng cho từng sản phẩm** | Tài liệu **chưa có** Input tồn kho đầu kỳ và danh sách các lượt nhập hàng theo từng sản phẩm; mới chỉ có biến tổng quát `T` (chu kỳ nhập) và `Q` (số lượng mỗi lần nhập) ở mức toàn cửa hàng. | Bổ sung vào Nhóm 1 (hoặc tách thành nhóm Kho & Nhập hàng): tồn kho đầu kỳ $I_{i,0}$ và danh sách các lượt nhập hàng $\{(t_{ij}, Q_{ij}, c_{ij}, \text{ship}_{ij})\}$ cho từng sản phẩm $i$. Giữ `T`, `Q` làm tham số mặc định khi người dùng chưa nhập phiếu nhập chi tiết. |
| 3 | **Dự báo dựa trên dữ liệu tồn kho & lượt nhập** | Chưa đề cập đầu ra dự báo kho vận và dự báo biến động giá vốn từ lịch sử nhập hàng. | Bổ sung vào mục **Output / Mục tiêu**: (a) Giá vốn bình quân gia quyền $\bar{c}_i$, (b) Dự báo tồn kho cuối kỳ $I_{i,\text{end}}$ & cảnh báo thiếu hàng (stockout) nếu $I_{i,\text{end}} < 0$, (c) Số ngày đủ hàng (Days of Cover), (d) Tồn kho bình quân thực tế $\bar{I}_i$ cấp cho Nhóm B, (e) Dự báo đơn giá nhập lô kế tiếp bằng hồi quy Bình phương tối thiểu khi có $\ge 2$ lượt nhập. |
| 4 | **Cấu trúc sổ quỹ & 6 cơ sở tính chi phí (A–D)** | Mới liệt kê tên 4 nhóm chi phí A, B, C, D; chưa chuẩn hóa cách tính cho từng khoản chi động do người dùng tự thêm. | Định nghĩa rõ 6 cơ sở tính chi phí cho mỗi khoản chi: `cố định/tháng`, `theo sản lượng bán`, `% doanh thu`, `theo số lượt nhập`, `theo tồn kho bình quân`, và `% giá vốn (COGS)`. Làm rõ rằng tổng giá vốn hàng bán và phí vận chuyển lô nhập của danh sách sản phẩm tự động kết chuyển vào **Nhóm A**. |
| 5 | **Kỳ phân tích chuẩn (Time Horizon)** | Chưa chốt khung thời gian chuẩn giữa `T` (tính theo ngày) và chi phí vận hành (thường theo tháng). | Quy ước rõ kỳ phân tích chuẩn là **1 tháng (30 ngày)** để mọi đại lượng $x_i$, $R$, $C$, $T$ và số ngày đủ hàng nhất quán về thứ nguyên. |
| 6 | **Phạm vi thuật toán Phương pháp tính & Output mở rộng** | Mới nêu chung *"ước lượng tác động để xây dựng phương trình"* và tìm $P = 0$. | Ghi tường minh các phương pháp tính được áp dụng: (1) Bình phương tối thiểu (hàm cầu $D_i(p_i)$ và xu hướng giá nhập), (2) Khử Gauss giải hệ PT chuẩn & Spline, (3) Nội suy bảng chiết khấu nhập sỉ, (4) Giải PT phi tuyến (Chia đôi / Dây cung / Newton–Raphson) cho $P(X) = 0$ và khoảng giá hòa vốn $[p_{\min}, p_{\max}]$, (5) Tìm giá tối ưu $p^*$ (Golden Section Search), (6) Đạo hàm số & Sai số truyền lan ($P \pm \Delta P$). |

---

## 2. Đề xuất phần Mô hình toán học cập nhật (có thể đưa thẳng vào tài liệu)

### 2.1. Kỳ phân tích & Ký hiệu đầu vào
- **Kỳ phân tích chuẩn**: $1\text{ tháng} = 30\text{ ngày}$.
- **Danh mục $n$ sản phẩm ($i = 1, \dots, n$)**:
  - Giá bán $p_i$, sản lượng tiêu thụ dự kiến $x_i$ (nhập trực tiếp hoặc khớp hàm cầu $x_i = D_i(p_i)$).
  - Giá vốn chuẩn / giá trị đơn vị tồn đầu kỳ $c_{i,0}$, tồn kho đầu kỳ $I_{i,0}$.
  - Danh sách $k_i$ lượt nhập hàng trong kỳ: $\{(t_{ij}, Q_{ij}, c_{ij}, s_{ij})\}_{j=1}^{k_i}$ (ngày nhập, số lượng nhập, đơn giá nhập, phí vận chuyển lô).
- **Sổ quỹ chi phí (4 nhóm A, B, C, D)**: Tập các khoản chi động $e_m = (\text{nhóm}, \text{cách tính}, \text{định mức}, \text{quy mô})$.
- **Yếu tố điều chỉnh tùy chọn**: Chu kỳ nhập mặc định $T$ (ngày), quy mô lô nhập mặc định $Q$ (sp), quy mô hoạt động $S$ (hệ số chi phí cố định $S^{0.85}$).

### 2.2. Công thức dự báo tồn kho & giá vốn từ lượt nhập hàng
- **Tổng nguồn cung sẵn có**:
  $$A_i = I_{i,0} + \sum_{j=1}^{k_i} Q_{ij}$$
- **Dự báo tồn kho cuối kỳ & thiếu hụt (Stockout)**:
  $$I_{i,\text{end}} = A_i - x_i, \qquad \text{Thiếu hụt}_i = \max(0, -I_{i,\text{end}})$$
- **Tồn kho bình quân thực tế trong kỳ**:
  $$\bar{I}_i = \frac{I_{i,0} + \max(0, I_{i,\text{end}})}{2}$$
- **Số ngày đủ hàng (Days of Cover)**:
  $$\text{DOI}_i = \frac{A_i}{x_i / 30}$$
- **Giá vốn bình quân gia quyền** *(khi có phiếu nhập và không bật bảng chiết khấu nội suy)*:
  $$\bar{c}_i = \frac{I_{i,0} \cdot c_{i,0} + \sum_{j=1}^{k_i} Q_{ij} c_{ij}}{I_{i,0} + \sum_{j=1}^{k_i} Q_{ij}}$$
- **Dự báo đơn giá nhập lượt tiếp theo** *(khi $k_i \ge 2$)*: Khớp đường thẳng Bình phương tối thiểu qua chuỗi $(j, c_{ij})$ để ước lượng $\hat{c}_{i, k_i+1}$ và nhận diện xu hướng tăng/giảm giá đầu vào.

### 2.3. Cán cân tài chính & Điểm cân bằng đa sản phẩm
- **Tổng doanh thu**: $R = \sum_{i=1}^n p_i x_i$.
- **Tổng chi phí**: $C = C_A + C_B + C_C + C_D$, trong đó $C_A$ bao gồm tổng giá vốn hàng bán $\sum_{i=1}^n \bar{c}_i x_i$, tổng phí vận chuyển các lượt nhập $\sum_{i,j} s_{ij}$ và các khoản chi Nhóm A trong sổ quỹ.
- **Lợi nhuận**: $P = R - C$.
- **Điểm cân bằng tài chính đa sản phẩm**: Đặt tổng sản lượng danh định $X_0 = \sum_{i=1}^n x_i$ và tỷ trọng bán hàng $w_i = x_i / X_0$. Giải phương trình phi tuyến 1 biến theo tổng sản lượng $X$:
  $$P(X) = \sum_{i=1}^n p_i (w_i X) - C(w_1 X, \dots, w_n X, \dots) = 0$$
  tìm nghiệm $X^*$ bằng **Chia đôi / Dây cung / Newton–Raphson**, từ đó suy ra sản lượng hòa vốn của từng mặt hàng $x_i^* = w_i X^*$ và doanh thu hòa vốn $R^* = R(X^*)$.

---

## 3. Hành động đề nghị cho bên viết tài liệu
1. Bổ sung mục **Tồn kho đầu kỳ & Các lượt nhập hàng từng sản phẩm** vào phần Input (và nêu rõ quy tắc ưu tiên: nếu người dùng nhập phiếu nhập thực tế thì dùng số liệu thực tế; nếu chưa nhập thì mới ước tính theo `T`, `Q`).
2. Cập nhật phần **Mô hình toán học tổng quát** từ dạng đơn sản phẩm $R = p \cdot x$ sang dạng đa sản phẩm $R = \sum p_i x_i$ kèm khái niệm tỷ trọng cơ cấu $w_i$ cho điểm hòa vốn.
3. Chuẩn hóa danh mục **6 cách tính chi phí** trong Sổ quỹ A–D và kỳ phân tích **30 ngày / tháng**.
4. Bổ sung phần **Dự báo kho (thiếu hàng, ngày đủ hàng, xu hướng giá nhập)** và **Sai số truyền lan ($P \pm \Delta P$)** vào mục Mục tiêu / Output của tài liệu.
