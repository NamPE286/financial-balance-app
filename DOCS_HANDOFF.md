# HANDOFF TINH CHỈNH TÀI LIỆU DỰ ÁN — CÂN BẰNG TÀI CHÍNH CHO DOANH NGHIỆP

- **Người gửi**: Đội phát triển ứng dụng (Engineering / Numerical Modeling)
- **Người nhận**: Đội biên soạn tài liệu bài toán (Product / Documentation)
- **Tài liệu gốc đối chiếu**: *Tài liệu dự án Cân bằng tài chính cho doanh nghiệp — XÁC ĐỊNH BÀI TOÁN* (2 trang)
- **Phiên bản cập nhật**: v2 — Đồng bộ theo kiến trúc đa sản phẩm, tồn kho & phiếu nhập từng sản phẩm, yếu tố điều chỉnh `T, Q, S` theo từng sản phẩm, tự động ước lượng biên độ sai số và phân tách rõ màn hình Nhập liệu / Chi tiết sản phẩm / Báo cáo.

---

## 1. Bảng tổng hợp các điểm tài liệu gốc chưa đáp ứng & đề xuất tinh chỉnh

| # | Hạng mục | Thực trạng trong tài liệu gốc (2 trang) | Đề xuất tinh chỉnh vào tài liệu chính thức |
|---|---|---|---|
| 1 | **Mô hình đa sản phẩm ($i = 1 \dots n$)** | Nhóm Input 1 ghi *"Giá bán từng loại sản phẩm (`p`)"*, nhưng phần Mô hình toán học cuối trang 2 vẫn viết đơn biến $R = p \cdot x$. | Cập nhật thành $R = \sum_{i=1}^n p_i x_i$. Bổ sung giả thiết **tỷ trọng cơ cấu bán hàng** $w_i = x_i / X_0$ để quy phương trình điểm hòa vốn nhiều biến về 1 biến tổng sản lượng $P(X^*) = 0$, từ đó phân bổ điểm hòa vốn cho từng sản phẩm $x_i^* = w_i X^*$. |
| 2 | **Tồn kho đầu kỳ & nhiều lượt nhập hàng cho từng sản phẩm** | Chưa có Input tồn kho đầu kỳ $I_{i,0}$ và danh sách các lượt nhập hàng cho từng sản phẩm. | Bổ sung vào Input cấp sản phẩm: tồn đầu kỳ $I_{i,0}$ và danh sách $k_i$ lượt nhập kho $\{(t_{ij}, Q_{ij}, c_{ij}, s_{ij})\}$. Khi có phiếu nhập thực tế, ưu tiên tính **giá vốn bình quân gia quyền** $\bar{c}_i$, **tồn kho bình quân thực tế** $\bar{I}_i$ và **tổng phí vận chuyển lô** $\sum s_{ij}$ cộng thẳng vào Nhóm A. |
| 3 | **Yếu tố điều chỉnh `T, Q, S` ở cấp từng sản phẩm** | Đặt `T, Q, S` như 3 tham số chung toàn cửa hàng. Thực tế mỗi mặt hàng có chu kỳ nhập và quy mô lô hoàn toàn khác nhau (vd: sữa tươi `T = 3 ngày`, quần âu `T = 10 ngày`). | Chuyển ký hiệu thành $(T_i, Q_i, S_i)$ gắn riêng với từng sản phẩm $i$ (cấu hình trong menu từng item của trang **Kho & Nhập hàng**). Hệ số quy mô chung cho chi phí cố định toàn cửa hàng tính bằng bình quân gia quyền theo doanh thu $\bar{S}^{0.85}$. |
| 4 | **Sổ quỹ chi phí động (A–D) & chi phí gắn riêng sản phẩm** | Mới nêu tên 4 nhóm chi phí A, B, C, D; chưa phân biệt chi phí chung toàn cửa hàng với chi phí trực tiếp của riêng 1 sản phẩm. | Chuẩn hóa **6 cơ sở tính chi phí**: `cố định/tháng`, `theo sản lượng`, `% doanh thu`, `theo lượt nhập`, `theo tồn kho BQ`, `% giá vốn (COGS)`. Bổ sung trường phạm vi áp dụng (`toàn cửa hàng` hoặc `gắn riêng sản phẩm i`) để tính **lợi nhuận đóng góp ròng** của từng mặt hàng. |
| 5 | **Tự động tính biên độ sai số đầu vào cho từng sản phẩm** | Chưa có cơ chế lượng hóa độ bất định của các con số ước lượng. | Bổ sung công thức **tự động ước lượng biên độ sai số** $(\Delta p_i\%, \Delta x_i\%, \Delta c_i\%)$ từ chính dữ liệu thực tế: hệ số biến thiên $CV = \sigma/\mu$ của chuỗi đơn giá nhập hàng, sai số khớp chuẩn hóa $\text{RMSE}/x_i$ của hàm cầu $D_i(p_i)$ và độ phân tán dải giá khảo sát — không bắt người dùng tự đoán % sai số. |
| 6 | **Dự báo kho & xu hướng giá vốn từ dữ liệu nhập hàng** | Chưa đưa bài toán dự báo thiếu hàng và dự báo giá vốn vào mục Output / Mục tiêu. | Bổ sung Output: dự báo tồn kho cuối kỳ $I_{i,\text{end}}$, cảnh báo thiếu hàng (stockout) nếu $I_{i,\text{end}} < 0$, số ngày đủ hàng (DOI), và **dự báo đơn giá nhập lô tiếp theo** bằng hồi quy Bình phương tối thiểu trên chuỗi phiếu nhập ($k_i \ge 2$). |
| 7 | **Phân tách luồng màn hình & Kỳ phân tích chuẩn** | Chưa mô tả phân rã nghiệp vụ theo màn hình quản trị bán hàng và chưa chốt kỳ phân tích chuẩn. | Chốt kỳ chuẩn **1 tháng = 30 ngày**; phân tách rõ: (a) 3 trang thuần nhập liệu (*Danh sách sản phẩm*, *Sổ quỹ*, *Kho & Nhập hàng*), (b) trang *Thông tin chi tiết sản phẩm* (mở khi bấm vào SP, có tab Phân tích Phương pháp tính), và (c) trang *Báo cáo tài chính* tập trung toàn bộ số liệu tính toán toàn cửa hàng. |

---

## 2. Đề xuất phần Mô hình toán học chuẩn hóa (đưa thẳng vào tài liệu)

### 2.1. Kỳ phân tích & Input
- **Kỳ phân tích chuẩn**: $1\text{ tháng} = 30\text{ ngày}$.
- **Tập $n$ sản phẩm ($i = 1, \dots, n$)**:
  - Giá bán $p_i$, giá vốn chuẩn/tồn đầu $c_{i,0}$, tồn kho đầu kỳ $I_{i,0}$, sản lượng dự kiến $x_i$ (hoặc khớp hàm cầu $x_i = D_i(p_i)$).
  - Tập $k_i$ lượt nhập kho trong kỳ: $\{(t_{ij}, Q_{ij}, c_{ij}, s_{ij})\}_{j=1}^{k_i}$.
  - Yếu tố điều chỉnh riêng của sản phẩm: $(T_i, Q_i, S_i)$.
- **Tập $m$ giao dịch Sổ quỹ ($r = 1, \dots, m$)**: Mỗi phiếu chi gồm $(\text{nhóm} \in \{A,B,C,D\}, \text{cách tính}, \text{định mức}, \text{phạm vi: chung hoặc SP } i)$.

### 2.2. Dự báo tồn kho, giá vốn & xu hướng giá nhập từng sản phẩm
- **Tổng nguồn hàng sẵn có**: $A_i = I_{i,0} + \sum_{j=1}^{k_i} Q_{ij}$.
- **Dự báo tồn cuối kỳ & thiếu hụt**: $I_{i,\text{end}} = A_i - x_i$, $\text{Thiếu hụt}_i = \max(0, -I_{i,\text{end}})$.
- **Tồn kho bình quân**: $\bar{I}_i = \frac{I_{i,0} + \max(0, I_{i,\text{end}})}{2}$ *(nếu chưa có dữ liệu tồn/nhập thì dự phòng theo $T_i, Q_i$: $Q_i/2 + x_i T_i / 60$)*.
- **Số ngày đủ hàng**: $\text{DOI}_i = \frac{A_i}{x_i / 30}$.
- **Giá vốn bình quân gia quyền** *(khi có phiếu nhập & không bật bảng chiết khấu nội suy)*:
  $$\bar{c}_i = \frac{I_{i,0} c_{i,0} + \sum_{j=1}^{k_i} Q_{ij} c_{ij}}{I_{i,0} + \sum_{j=1}^{k_i} Q_{ij}}$$
- **Dự báo giá nhập lô tiếp theo** *(khi $k_i \ge 2$)*: Khớp đường thẳng Bình phương tối thiểu qua chuỗi $(j, c_{ij})$ để dự báo $\hat{c}_{i, k_i+1}$.

### 2.3. Cán cân tài chính, Điểm hòa vốn & Sai số truyền lan tự động
- **Doanh thu & Lợi nhuận**: $R = \sum_{i=1}^n p_i x_i$, $C = C_A + C_B + C_C + C_D$, $P = R - C$.
- **Điểm hòa vốn đa sản phẩm**: Với tỷ trọng $w_i = x_i / \sum x_k$, giải phương trình phi tuyến 1 ẩn:
  $$P(X) = \sum_{i=1}^n p_i (w_i X) - C(w_1 X, \dots, w_n X) = 0$$
  bằng **Chia đôi / Dây cung / Newton–Raphson** để tìm $X^*$, rồi phân bổ $x_i^* = w_i X^*$.
- **Tối ưu giá bán từng sản phẩm**: Khi sản phẩm $i$ bật hàm cầu $x_i = D_i(p_i)$, giải $P(p_i) = 0$ để tìm khoảng giá có lãi $[p_{\min}, p_{\max}]$ và dùng **Golden Section Search** tìm giá tối ưu $p_i^* = \arg\max P(p_i)$.
- **Tự động tính biên độ sai số & Sai số truyền lan**:
  - $\Delta c_i\% = \text{CV}(\{c_{ij}\})$, $\Delta x_i\% \propto \text{RMSE}(D_i)/x_i$ (hoặc $\text{CV}(\{Q_{ij}\})$), $\Delta p_i\%$ từ phân tán dải giá khảo sát / truyền dẫn giá vốn.
  - Tính đạo hàm riêng số $\partial P / \partial v_k$ bằng sai phân trung tâm để cho ra sai số giới hạn $\Delta P_{\max} = \sum |\partial P/\partial v_k| \Delta v_k$ và sai số thống kê $\Delta P_{\text{RSS}} = \sqrt{\sum (\partial P/\partial v_k \cdot \Delta v_k)^2}$.

---

## 3. Hành động đề nghị cho bên viết tài liệu
1. Cập nhật phần **Input** bổ sung tồn đầu kỳ $I_{i,0}$, danh sách phiếu nhập theo từng SP, chuyển `T, Q, S` về cấp sản phẩm và chuẩn hóa 6 cách tính Sổ quỹ (kèm phạm vi gắn SP).
2. Cập nhật phần **Mô hình toán học** từ đơn sản phẩm sang đa sản phẩm $R = \sum p_i x_i$ và định nghĩa cơ cấu tỷ trọng $w_i$ cho điểm hòa vốn.
3. Bổ sung mục **Các phương pháp tính áp dụng** (Khử Gauss, Bình phương tối thiểu, Nội suy, Chia đôi/Dây cung/Newton–Raphson, Golden Section Search, Đạo hàm số & Sai số truyền lan tự động) khớp với hướng dẫn demo trong [DEMO_GUIDE.md](./DEMO_GUIDE.md).
