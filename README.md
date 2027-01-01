# Chương 01 / Bài giảng 01 (Lecture 01): Client-Server Form-Validation Split Layout (Architecting Latency Hiding)

## (A) THÔNG TIN TRƯỜNG, HỌC PHẦN VÀ SINH VIÊN

| Hạng mục | Thông tin chi tiết |
| :--- | :--- |
| **Trường / Học viện** | Học viện Công nghệ Bưu chính Viễn thông - Phân viện Thành phố Hồ Chí Minh (PTITHCM) |
| **Khoa** | Khoa Công nghệ Thông tin 2 |
| **Môn học phần** | `INT1405` - Hệ thống Phân tán (*Distributed Systems*) |
| **Giảng viên hướng dẫn** | Thầy Lê Hà Thanh (`lehathanh@ptithcm.edu.vn`) |
| **Mã sinh viên** | `N23DCCN024` |
| **Họ và tên** | **Trần Lê Quang Hữu** |
| **Email trường cấp** | `n23dccn024@student.ptithcm.edu.vn` |

---

## (B) MÔ TẢ BÀI TẬP, HƯỚNG DẪN CÀI ĐẶT - THỰC THI VÀ HÌNH ẢNH MINH CHỨNG

### 1. Thông tin & Mô tả bài tập
- **Thuộc chương / bài giảng:** **Chương 01 / Bài giảng 01 (Lecture 01)**
- **Phân nhóm bài tập:** Group 1 - Attendance Labs (Bài tập tính điểm chuyên cần)
- **Tên bài tập:** **Client-Server Form-Validation Split Layout (Architecting Latency Hiding)**
- **Mô tả yêu cầu kỹ thuật cốt lõi:**
  Thiết kế và hiện thực kiến trúc phân tách Máy khách - Máy chủ (Client-Server Split Architecture) nhằm đẩy khâu kiểm tra định dạng dữ liệu đầu vào về phía trình duyệt máy khách (JavaScript Pre-Validation) để che giấu độ trễ mạng diện rộng (WAN RTT Latency), đồng thời vẫn duy trì lớp kiểm định độc lập trên Server (Authoritative Re-validation / Defense-in-Depth) chống can thiệp giả mạo từ phía Client.

#### Thang điểm đánh giá theo chuẩn của Giảng viên (Grading Rubric - 100%):
| Tiêu chí đánh giá | Trọng số | Nội dung kiểm chứng đạt được |
| :--- | :---: | :--- |
| **Architecture & Latency-Hiding Rationale** | `40%` | Lý giải rõ cơ chế kiểm tra tại Client giảm thiểu số lượt đồng bộ RTT qua mạng WAN. |
| **Client-Server Split & Interface Design** | `35%` | Ranh giới rõ ràng giữa kiểm tra nhanh tại Client (JS) và API kiểm định chính thức trên Server (`/api/register`). |
| **Edge-Case & Security Considerations** | `25%` | Tái kiểm định toàn bộ dữ liệu tại Server (`HTTP 422` / `200`) ngăn chặn giả mạo gói tin khi bỏ qua trình duyệt. |

---

### 2. Danh mục Mã nguồn, Dữ liệu mẫu & Báo cáo trong thư mục
| Tệp / Thư mục | Vai trò & Nội dung |
| :--- | :--- |
| `server.py` | HTTP Server mô phỏng độ trễ WAN và tái kiểm định dữ liệu độc lập (`POST /api/register`). |
| `static/index.html`, `app.js`, `style.css` | Giao diện Web tương tác so sánh trực quan Mode A (Server-only) và Mode B (Client Pre-validation). |
| `sample_registrations.json` | Dữ liệu mẫu gồm bản ghi lỗi định dạng (faulty) và bản ghi đăng ký hợp lệ (valid). |
| `test_lab1.py` | Bộ kiểm thử tự động đo kiểm độ trễ Mode A vs Mode B (~1700x–2000x speedup). |
| `report.md` | Báo cáo phân tích kiến trúc, 8 Ảo tưởng của Peter Deutsch và lời giải câu hỏi ôn tập Slide 20. |
| `screenshots/execution_result.png` | Ảnh chụp màn hình minh chứng chương trình và bộ kiểm thử đã chạy thành công. |

---

### 3. Hướng dẫn Cài đặt và Thực thi (Chạy) Chương trình

#### Yêu cầu môi trường:
- **Ngôn ngữ:** Python `3.10+` (đã kiểm thử thực tế trên **Python 3.13**).
- **Thư viện:** Chỉ sử dụng **100% thư viện chuẩn của Python** (*Python Standard Library*), **không** cần cài đặt bất kỳ gói `pip` bên ngoài nào để chạy chương trình và bộ test.

#### Các bước cài đặt & chạy chương trình:
1. **Clone kho mã nguồn từ Git:**
   ```bash
   git clone https://github.com/codebangcontim/INT1405-Chuong01-Latency-Hiding.git
   cd INT1405-Chuong01-Latency-Hiding
   ```
2. **Thực thi chương trình mô phỏng & kiểm thử tự động:**
   ```powershell
   # Chạy Web Server mô phỏng kiến trúc che giấu độ trễ WAN
   python server.py
   # Sau đó mở trình duyệt tại: http://127.0.0.1:8080/

   # Chạy bộ kiểm thử tự động và đo kiểm độ trễ Mode A vs Mode B
   python test_lab1.py
   ```

---

### 4. Hình ảnh Chụp màn hình Minh chứng Chương trình Đã Chạy

#### Giao diện Web thực tế (`http://127.0.0.1:8080`) — Mode B chặn dữ liệu lỗi ngay tại Client trong `0.20 ms` (tiết kiệm `~700 ms` WAN RTT):
![Ảnh chụp màn hình giao diện Web Lab 01](./screenshots/web_ui_live.png)

#### Kết quả chạy kiểm thử tự động trên Terminal (`test_lab1.py`):
![Ảnh chụp màn hình kết quả chạy chương trình Chương 01 / Bài giảng 01 (Lecture 01)](./screenshots/execution_result.png)

### Biểu đồ đo kiểm hiệu năng che giấu độ trễ (Mode A vs Mode B)
![Biểu đồ đo kiểm độ trễ Mode A vs Mode B](./screenshots/latency_benchmark.png)

---

> Xem thêm phân tích lý thuyết chuyên sâu, sơ đồ kiến trúc và lời giải các câu hỏi ôn tập cuối bài giảng tại tệp [report.md](./report.md).
