# ATMOS AI Ground-Truth Verification & Post-Processing Pipeline

Pipeline Python (Giai đoạn 2 + Giai đoạn 3) tải số liệu **thực đo lịch sử tại trạm khí tượng WMO** và đối chiếu / huấn luyện mô hình AI hậu xử lý dự báo đa mô hình (7 mô hình Vật lý + **ECMWF AIFS 0,25° AI**).

## 1. Nguồn dữ liệu thực đo & dự báo quá khứ
- **Thực đo trạm lịch sử (Ground Truth)**: [Meteostat Bulk v2](https://bulk.meteostat.net/v2/) theo giờ cho 6 trạm WMO tại Việt Nam:
  - `hcm` (`48900` · Tân Sơn Nhất), `hanoi` (`48820` · Nội Bài), `danang` (`48855` · Đà Nẵng), `nhatrang` (`48877` · Nha Trang), `cantho` (`48914` · Cần Thơ), `quynhon` (`48870` · Quy Nhơn).
  - Bổ sung snapshot METAR trực tiếp từ AviationWeather (`live_metar.json`).
- **Dự báo quá khứ +24 giờ (`_previous_day1`)**: Open-Meteo `previous-runs-api` cho 7 hệ thống vật lý (`ecmwf_ifs025`, `gfs_global`, `icon_global`, `jma_seamless`, `gem_seamless`, `meteofrance_seamless`, `ukmo_seamless`) và mô hình AI vận hành **`ecmwf_aifs025_single`**.

## 2. Chạy Giai đoạn 2 — Tải & căn chỉnh dữ liệu
```bash
python ai/collect_ground_history.py --start 2025-09-01 --end 2026-02-25
```
Kết quả lưu tại `raw/ground_history/*_aligned.csv` và `raw/ground_history/manifest.json` (bị loại khỏi Git qua `.gitignore`).

## 3. Chạy Giai đoạn 3 — Huấn luyện & kiểm thử AI LightGBM
```bash
python ai/train_ai_postproc.py
```
- **Tách dữ liệu nghiêm ngặt (không rò rỉ tương lai)**:
  - Huấn luyện: `<= 2025-12-25` (15% cuối cửa sổ train dùng cho early stopping).
  - **Khoảng trống cách ly (Purge gap)**: `7 ngày` (`2025-12-26` → `2026-01-01`).
  - Kiểm thử độc lập ngoài mẫu (Test): `2026-01-02` → `2026-02-25`.
- **Đối chiếu 5 phương pháp** trên cùng tập giờ kiểm thử thực đo:
  1. `ecmwf_ifs` (ECMWF IFS 0,25° đơn lẻ)
  2. `ecmwf_aifs` (ECMWF AIFS 0,25° AI đơn lẻ)
  3. `equal_weight` (Trung bình đều 7 mô hình vật lý)
  4. `emos_ridge` (Hồi quy tuyến tính Ridge + điều hòa ngày/năm)
  5. `ai_lgbm` (LightGBM Mean + Quantile `p10/p50/p90` trên đặc trưng 7 mô hình vật lý, tín hiệu AIFS, độ lệch tổ hợp, biến phụ và điều hòa thời gian)
- Xuất báo cáo tóm tắt `dist/ai-benchmark.json` để nhúng vào Tab **04 · Phương pháp** của ATMOS.
