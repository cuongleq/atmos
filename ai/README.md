# ATMOS AI Ground-Truth Verification & Browser Hybrid Inference

Pipeline Python tải **12 tháng** số liệu thực đo trạm WMO tại Việt Nam, số liệu độ phân giải cao **Đắk Lắk mới** (`ERA5-Land 9km + NASA GPM IMERG`), huấn luyện **AI Hybrid (EMOS 8 mô hình + LightGBM phần dư + hiệu chuẩn khoảng Split-Conformal CQR)** và xuất gói suy luận chạy trực tiếp trong trình duyệt (`dist/ai-models.json`).

## 1. Phạm vi 17 trạm WMO hoạt động liên tục tại Việt Nam (Meteostat Bulk v2)
- **Đông Bắc & Tây Bắc**: `caobang` (`48808`), `langson` (`48830`), `sonla` (`48806`)
- **Đồng bằng Bắc Bộ & Duyên hải Bắc**: `hanoi` (`48820` · VVNB), `haiphong` (`48826` · Phù Liễn)
- **Bắc & Trung Trung Bộ**: `thanhhoa` (`48840`), `vinh` (`48845` · VVVH), `donghoi` (`48848` · VVDH), `hue` (`48852` · VVPB), `danang` (`48855` · VVDN)
- **Tây Nguyên & Nam Trung Bộ**: `pleiku` (`48866` · VVPK, cao 801 m), `quynhon` (`48870` · VVQN), `nhatrang` (`48877` · VVNT), `phanthiet` (`48887` · VVPT)
- **Nam Bộ & Hải đảo**: `hcm` (`48900` · VVTS), `phuquoc` (`48917` · VVPQ), `camau` (`48914` · VVCM)

## 2. Bộ dữ liệu chuyên biệt tỉnh Đắk Lắk mới (6 tiểu vùng · 9 km + Mưa vệ tinh)
Hai trạm WMO `48875` (Buôn Ma Thuột) và `48873` (Tuy Hòa) không phát dữ liệu mở trên Meteostat/NOAA NCEI/AWC, nên `ai/collect_daklak.py` thu thập 6 tiểu vùng (`dl_bmt`, `dl_buonho`, `dl_mdrak`, `dl_songhinh`, `dl_tuyhoa`, `dl_songcau`) từ:
- **ERA5-Land 9 km**: nhiệt độ 2 m, độ ẩm 2 m, điểm sương (`era5_seamless` dự phòng gió & điểm ven biển).
- **NASA POWER Hourly GPM IMERG**: lượng mưa vệ tinh `PRECTOTCORR` theo giờ.
- **Open-Meteo Previous-Runs (+24h)**: 7 mô hình vật lý + `ecmwf_aifs025_single`.

```bash
python ai/collect_daklak.py --start 2025-03-01 --end 2026-02-25
python ai/train_daklak_ai.py
```

## 3. Kết nối Vrain Open API (`ai/collect_vrain.py`)
Module kết nối chính thức tới **WATEC Vrain Open API** (`dev.vrain.vn` / `openapi.vrain.vn`) sử dụng `VRAIN_API_KEY` (header `x-api-key`), tự động chia khung <= 7 ngày và lọc trạm thuộc Đắk Lắk / Phú Yên:
```bash
python ai/collect_vrain.py --dry-run
# Khi đã được WATEC cấp API key:
set VRAIN_API_KEY=your_partner_key
python ai/collect_vrain.py --start 2026-11-15 --end 2026-11-28
```
