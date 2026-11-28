# ATMOS AI Ground-Truth Verification & Browser Hybrid Inference

Pipeline Python tải **12 tháng** số liệu thực đo đa nguồn phủ sóng **100% lãnh thổ Việt Nam** (đất liền, cao nguyên, ĐBSCL và biển đảo Hoàng Sa · Trường Sa), huấn luyện **AI Hybrid & AI Không gian 31 đặc trưng (EMOS 8 mô hình + LightGBM phần dư + hiệu chuẩn khoảng Split-Conformal CQR)** và xuất gói suy luận chạy trực tiếp trong trình duyệt (`dist/ai-models.json`).

## 1. Mạng lưới 30 điểm quan trắc đa nguồn toàn quốc

### A. 17 trạm WMO hoạt động liên tục tại Việt Nam (Meteostat Bulk v2)
- **Đông Bắc & Tây Bắc**: `caobang` (`48808`), `langson` (`48830`), `sonla` (`48806`)
- **Đồng bằng Bắc Bộ & Duyên hải Bắc**: `hanoi` (`48820` · VVNB), `haiphong` (`48826` · Phù Liễn)
- **Bắc & Trung Trung Bộ**: `thanhhoa` (`48840`), `vinh` (`48845` · VVVH), `donghoi` (`48848` · VVDH), `hue` (`48852` · VVPB), `danang` (`48855` · VVDN)
- **Tây Nguyên & Nam Trung Bộ**: `pleiku` (`48866` · VVPK, cao 801 m), `quynhon` (`48870` · VVQN), `nhatrang` (`48877` · VVNT), `phanthiet` (`48887` · VVPT)
- **Nam Bộ & Hải đảo**: `hcm` (`48900` · VVTS), `phuquoc` (`48917` · VVPQ), `camau` (`48914` · VVCM)

### B. 6 tiểu vùng tỉnh Đắk Lắk mới (`ai/collect_daklak.py`)
`dl_bmt`, `dl_buonho`, `dl_mdrak`, `dl_songhinh`, `dl_tuyhoa`, `dl_songcau` — đối chiếu bằng **ERA5-Land 9 km** + **NASA POWER GPM IMERG** (`PRECTOTCORR`) + **ERA5 Seamless**.

### C. 7 điểm neo chiến lược toàn quốc (`ai/collect_vietnam_anchors.py`)
`vn_sapa` (1.514 m), `vn_hagiang` (120 m), `vn_dalat` (1.511 m), `vn_cantho` (3 m), `vn_condao` (6 m), `vn_hoangsa` (Hoàng Sa · 3 m), `vn_truongsa` (Trường Sa · 4 m).

## 2. Huấn luyện AI Không gian Toàn quốc 30 điểm (`ai/train_national_spatial_ai.py`)
Gộp cả **30 điểm** (~250.000 giờ đồng bộ), bổ sung 3 đặc trưng tọa độ & địa hình (`geo_lat`, `geo_lon`, `geo_elev_km`) thành vector **31 đặc trưng** (`SPATIAL_FEATURE_NAMES`), kiểm chứng:
- Tách thời gian độc lập (`train <= 2025-11-30`, purge 7 ngày, `test = 2025-12-08..2026-02-25`).
- Kiểm chứng tổng quát hóa **Leave-Location-Out (LLO)** trên 5 địa điểm chưa từng thấy (`vn_sapa`, `danang`, `dl_bmt`, `vn_dalat`, `vn_condao`).

```bash
python ai/collect_ground_history.py --start 2025-03-01 --end 2026-02-25
python ai/train_ai_postproc.py
python ai/collect_daklak.py --start 2025-03-01 --end 2026-02-25
python ai/train_daklak_ai.py
python ai/collect_vietnam_anchors.py --start 2025-03-01 --end 2026-02-25
python ai/train_national_spatial_ai.py
```

## 3. Kết nối Vrain Open API (`ai/collect_vrain.py`)
Module kết nối chính thức tới **WATEC Vrain Open API** (`dev.vrain.vn` / `openapi.vrain.vn`) sử dụng `VRAIN_API_KEY` (header `x-api-key`), tự động chia khung <= 7 ngày:
```bash
python ai/collect_vrain.py --dry-run
```
