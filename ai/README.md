# ATMOS AI Ground-Truth Verification & Browser Hybrid Inference

Pipeline Python tải **12 tháng** số liệu thực đo trạm WMO tại Việt Nam, huấn luyện **AI Hybrid (EMOS 8 mô hình + LightGBM phần dư + hiệu chuẩn khoảng Split-Conformal CQR)** và xuất gói suy luận chạy trực tiếp trong trình duyệt (`dist/ai-models.json`).

## 1. Phạm vi 17 trạm WMO hoạt động liên tục tại Việt Nam (Meteostat Bulk v2)
Trong tổng số 46 trạm mã Việt Nam có mặt trong danh mục lịch sử Meteostat, chỉ **17 vị trí độc lập** (cộng thêm trạm Hà Nội/Hải Phòng cận kề cùng chuỗi) duy trì đẩy báo cáo SYNOP/METAR **đều đặn hàng giờ suốt 2025–2026** (`>= 8.150` giờ/năm). Bộ thu thập mặc định gồm toàn bộ 17 trạm đại diện đầy đủ các vùng khí hậu:
- **Đông Bắc & Tây Bắc**: `caobang` (`48808`), `langson` (`48830`), `sonla` (`48806`)
- **Đồng bằng Bắc Bộ & Duyên hải Bắc**: `hanoi` (`48820` · VVNB), `haiphong` (`48826` · Phù Liễn)
- **Bắc & Trung Trung Bộ**: `thanhhoa` (`48840`), `vinh` (`48845` · VVVH), `donghoi` (`48848` · VVDH), `hue` (`48852` · VVPB), `danang` (`48855` · VVDN)
- **Tây Nguyên & Nam Trung Bộ**: `pleiku` (`48866` · VVPK, độ cao 801 m), `quynhon` (`48870` · VVQN), `nhatrang` (`48877` · VVNT), `phanthiet` (`48887` · VVPT)
- **Nam Bộ & Hải đảo**: `hcm` (`48900` · VVTS), `phuquoc` (`48917` · VVPQ), `camau` (`48914` · VVCM)

Dự báo quá khứ `+24h` (`_previous_day1`) lấy từ Open-Meteo `previous-runs-api` cho 7 hệ thống vật lý + **ECMWF AIFS 0,25° (`ecmwf_aifs025_single`)**.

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
