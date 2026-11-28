# ATMOS AI Ground-Truth Verification & Browser Hybrid Inference

Pipeline Python tải **12 tháng** số liệu thực đo trạm WMO tại Việt Nam, huấn luyện **AI Hybrid (EMOS 8 mô hình + LightGBM phần dư + hiệu chuẩn khoảng Split-Conformal CQR)** và xuất gói suy luận chạy trực tiếp trong trình duyệt (`dist/ai-models.json`).

## 1. Dữ liệu 12 tháng trên 8 trạm WMO Việt Nam
- **Thực đo trạm theo giờ**: Meteostat Bulk v2 cho 8 trạm trải dài 3 miền (`2025-03-01` → `2026-02-25`):
  - `hcm` (`48900`), `cantho` (`48914`), `nhatrang` (`48877`), `quynhon` (`48870`), `danang` (`48855`), `hue` (`48852`), `vinh` (`48845`), `hanoi` (`48820`).
- **Dự báo quá khứ +24h**: 7 hệ thống vật lý + **ECMWF AIFS 0,25° (`ecmwf_aifs025_single`)**.

## 2. Chạy thu thập & huấn luyện
```bash
python ai/collect_ground_history.py --start 2025-03-01 --end 2026-02-25
python ai/train_ai_postproc.py
```
- **Tách dữ liệu 12 tháng không rò rỉ**: Train 9 tháng (`<= 2025-11-30`), cách ly **7 ngày**, Test độc lập (`2025-12-08` → `2026-02-25`).
- **Kiến trúc Hybrid + Split-Conformal**:
  1. Xương sống tuyến tính `EMOS-8M-Ridge` trên 7 mô hình vật lý + `ECMWF AIFS` + điều hòa ngày.
  2. Cây phần dư `LightGBM` (`max_depth=4`, co cụm theo RMSE kiểm chứng `w_res`) học cấu trúc phi tuyến từ độ phân tán tổ hợp và biến phụ.
  3. Hiệu chuẩn bất định `Split-Conformal CQR` đưa độ phủ thực nghiệm về gần mục tiêu `80%` cho dải `10–90%`.
- Xuất `dist/ai-models.json` (nhúng chạy trực tiếp trên trình duyệt) và `dist/ai-benchmark.json` (hiển thị tại Tab `04 · Phương pháp`).
