#!/usr/bin/env python3
"""
Huấn luyện mô hình NLP tiếng Việt nhẹ tự xây dựng: ATMOS-MetLM v1
(14 nhóm ý định khí tượng - thủy văn - nông nghiệp - du lịch - tra cứu trực tuyến)

Kiến trúc:
- Chuẩn hóa tiếng Việt (NFC -> lowercase -> bỏ dấu -> mở rộng viết tắt phổ biến)
- Đặc trưng kết hợp: Word 1-2 gram + Character word-boundary (char_wb) 3-4 gram
- Sublinear TF-IDF (1 + ln(tf)) * idf + chuẩn hóa L2 toàn vectơ
- Phân loại đa nhãn One-vs-Rest L2 Logistic Regression (xác suất Sigmoid độc lập, hỗ trợ truy vấn ghép đa ý định)
- Đóng gói gọn < 100 KB ra dist/atmos-nlp-model.json để chạy 0-key, < 1 ms ngay trên trình duyệt.
"""

from __future__ import annotations

import json
import math
import re
import sys
import unicodedata
from collections import Counter
from pathlib import Path
from typing import Dict, List, Tuple

import numpy as np
from scipy.sparse import csr_matrix
from sklearn.linear_model import LogisticRegression
from sklearn.model_selection import StratifiedKFold
from sklearn.multiclass import OneVsRestClassifier

if hasattr(sys.stdout, "reconfigure"):
    sys.stdout.reconfigure(encoding="utf-8", errors="replace")

ROOT = Path(__file__).resolve().parent.parent
OUT_PATH = ROOT / "dist" / "atmos-nlp-model.json"

SHORTHAND_REPLACEMENTS: List[Tuple[str, str]] = [
    (r"\bko\b", "khong"),
    (r"\bk\b", "khong"),
    (r"\bkhg\b", "khong"),
    (r"\bdc\b", "duoc"),
    (r"\bdk\b", "duoc"),
    (r"\bbn\b", "bao nhieu"),
    (r"\bhn\b", "ha noi"),
    (r"\bsg\b", "sai gon"),
    (r"\btphcm\b", "ho chi minh"),
    (r"\bhcm\b", "ho chi minh"),
    (r"\bbmt\b", "buon ma thuot"),
    (r"\bdl\b", "da lat"),
    (r"\bnt\b", "nha trang"),
    (r"\bcn\b", "chu nhat"),
    (r"\bt7\b", "thu bay"),
    (r"\bt2\b", "thu hai"),
    (r"\bt3\b", "thu ba"),
    (r"\bt4\b", "thu tu"),
    (r"\bt5\b", "thu nam"),
    (r"\bt6\b", "thu sau"),
    (r"\bnhiet\b(?!\s+do)", "nhiet do"),
    (r"\btg\b", "thoi gian"),
    (r"\btl\b", "tra loi"),
]


def normalize_vi_text(text: str) -> str:
    """Chuẩn hóa tiếng Việt khớp 1:1 với normalizeViForNlp() trong src/app/app.ts."""
    s = unicodedata.normalize("NFC", str(text or "")).lower()
    s = s.replace("đ", "d")
    s = unicodedata.normalize("NFD", s)
    s = re.sub(r"[\u0300-\u036f]", "", s)
    s = re.sub(r"[^a-z0-9\s]", " ", s)
    s = re.sub(r"\s+", " ", s).strip()
    for pat, repl in SHORTHAND_REPLACEMENTS:
        s = re.sub(pat, repl, s)
    s = re.sub(r"\s+", " ", s).strip()
    return s


def extract_ngrams(norm_text: str) -> Counter:
    """Trích xuất Word 1-2 gram và char_wb 3-4 gram khớp 1:1 với trình duyệt."""
    counts: Counter = Counter()
    if not norm_text:
        return counts
    tokens = norm_text.split(" ")
    for i, tok in enumerate(tokens):
        if not tok:
            continue
        counts[f"w:{tok}"] += 1
        if i + 1 < len(tokens) and tokens[i + 1]:
            counts[f"w:{tok}_{tokens[i + 1]}"] += 1
        padded = f" {tok} "
        plen = len(padded)
        for n in (3, 4):
            if plen >= n:
                for k in range(plen - n + 1):
                    counts[f"c:{padded[k:k + n]}"] += 1
    return counts


INTENT_CORPUS: Dict[str, List[str]] = {
    "summary_today": [
        "Tóm tắt thời tiết hôm nay",
        "Thời tiết hôm nay thế nào",
        "Hôm nay trời ra sao",
        "Tình hình thời tiết hiện tại ở đây",
        "Bây giờ ngoài trời bao nhiêu độ",
        "Nhiệt độ hiện tại và độ ẩm lúc này",
        "Cảm giác thực tế ngoài trời lúc này",
        "Chiều nay thời tiết thế nào",
        "Sáng nay trời mát hay nóng",
        "Trưa nay thời tiết nóng bao nhiêu độ",
        "Tối nay thời tiết ra sao",
        "Đêm nay nhiệt độ xuống bao nhiêu",
        "Nhiệt độ cao nhất và thấp nhất hôm nay",
        "Hôm nay trời có nắng đẹp không",
        "Bây giờ trời có âm u nhiều mây không",
        "Áp suất khí quyển và độ ẩm hôm nay bao nhiêu",
        "Cho tôi bản tin thời tiết nhanh lúc này",
        "Tổng quan thời tiết khu vực đang xem hôm nay",
        "Hôm nay độ ẩm có cao không",
        "Chiều nay trời mát mẻ hay oi nóng",
        "Thời tiết sáng nay ở địa điểm này",
        "Trời hôm nay bao nhiêu độ C",
        "Tóm tắt nhanh tình hình nắng nóng hôm nay",
        "Ngoài trời hiện đang nắng hay râm",
        "Đêm nay trời có mát lạnh không",
        "Sáng nay có sương mù hay nắng sớm không",
        "Bản tin tổng hợp thời tiết trong ngày hôm nay",
        "Trưa nay nhiệt độ ngoài trời lên tới mấy độ",
        "hom nay thoi tiet the nao",
        "tom tat thoi tiet hom nay",
        "chieu nay troi ra sao bao nhieu do",
        "nhiet do bay gio la bn",
        "toi nay thoi tiet co mat ko",
        "cho minh xem thoi tiet hom nay",
        "tinh hinh troi hom nay the nao",
        "nhiet do cao nhat hom nay",
        "cam giac ngoai troi bay gio",
        "thoi tiet trua nay o day",
        "sang nay troi co lanh ko",
        "dem nay bao nhieu do",
        "ngoai troi bay gio nong hay mat",
        "tinh hinh nang nong hom nay",
    ],
    "rain_timing": [
        "Mấy giờ có mưa và xác suất mưa?",
        "Hôm nay có mưa không",
        "Khi nào trời bắt đầu mưa",
        "Mấy giờ thì mưa rơi",
        "Xác suất mưa hôm nay bao nhiêu phần trăm",
        "Chiều nay có mưa rào hay mưa dông không",
        "Tối nay có mưa không",
        "Đêm nay khả năng mưa thế nào",
        "Tổng lượng mưa 24 giờ tới là bao nhiêu mm",
        "Mưa có to không hay chỉ mưa nhỏ",
        "Có mưa lớn vượt 10 mm mỗi giờ không",
        "Sáng mai lúc mấy giờ có mưa",
        "Ngày mai lúc nào trời mưa",
        "Trời đang mưa thì bao giờ tạnh mưa",
        "Khả năng mưa lớn trong 24h tới",
        "Cơn mưa chiều nay kéo dài đến mấy giờ",
        "Tỷ lệ mưa hôm nay cao không",
        "Đỉnh mưa tập trung vào mấy giờ",
        "Có khả năng xuất hiện mưa dông khi mưa không",
        "Mưa phùn hay mưa rào vậy",
        "Từ giờ đến tối xác suất mưa cao nhất lúc nào",
        "Lượng mưa dự kiến hôm nay khoảng mấy ly",
        "Chiều mai liệu có mưa rào không",
        "Hôm nay chỗ này có khả năng mưa không",
        "Bây giờ trời có sắp đổ mưa chưa",
        "may gio co mua",
        "hom nay co mua ko",
        "xac suat mua bn phan tram",
        "chieu nay co mua ko",
        "toi nay co mua rao ko",
        "khi nao thi mua toi",
        "tong luong mua hom nay bao nhieu mm",
        "ngay mai co mua to ko",
        "co mua dong khong",
        "bao gio troi het mua",
        "kha nang mua trong 24 gio toi",
        "chieu mai may gio mua",
        "dem nay co mua lon ko",
        "ti le mua hom nay",
        "mua to hay mua nho",
        "sap mua chua vay",
        "luong mua du bao hom nay",
    ],
    "flood_river": [
        "Các con sông quanh đây và nguy cơ lũ thế nào?",
        "Tình hình mực nước các con sông gần đây",
        "Lưu lượng dòng chảy sông theo GloFAS hôm nay",
        "Có nguy cơ lũ quét hay ngập lụt quanh đây không",
        "Con sông nào gần vị trí này nhất",
        "Danh sách các con sông suối quanh khu vực",
        "Mực nước sông quanh đây có đang dâng cao không",
        "Chỉ số lũ GloFAS các sông lân cận ra sao",
        "Dòng chảy m3/s các con sông lân cận",
        "Mưa lớn có làm ngập úng vùng trũng ven sông không",
        "Nguy cơ sạt lở đất và lũ ống quanh đây",
        "Sông Sêrêpốk hoặc sông Ba có lũ không",
        "Cảnh báo ngập lụt hạ lưu các con sông",
        "Bán kính 25 km quanh đây có những con sông nào",
        "Lưu lượng nước về hồ chứa và sông suối",
        "Vùng ven sông này có dễ bị ngập khi mưa kéo dài không",
        "Theo dõi thủy văn và đỉnh lũ sông suối sắp tới",
        "Dữ liệu GloFAS đánh giá nguy cơ lũ sông thế nào",
        "Các con sông suối trong vùng có biến động dòng chảy không",
        "Mực nước sông và rủi ro lũ lụt hiện tại",
        "song quanh day co lu ko",
        "nguy co lu lut va ngap ung",
        "luu luong song glofas bao nhieu",
        "cac con song gan day",
        "muc nuoc song quanh day co dang cao ko",
        "co nguy co sat lo lu quet ko",
        "thong tin thuy van song suoi",
        "con song nao gan vi tri nay",
        "ngap lut quanh khu vuc nay",
        "dong chay song hom nay",
        "muc nuoc song hien tai",
        "lu ve cac con song quanh day",
        "canh bao lu lut song",
        "song suoi co bi ngap ko",
        "du bao nguy co lu lut song",
        "luu luong dong chay song m3/s",
        "nguy co lu song ba serepok",
        "vung trung ven song co ngap ko",
        "kiem tra tinh hinh song suoi",
        "muc bao dong lu song quanh day",
    ],
    "dry_window": [
        "Phun thuốc hoặc phơi đồ khung giờ nào đẹp?",
        "Hôm nay lúc nào trời tạnh ráo để phơi quần áo",
        "Khung giờ nào khô ráo không mưa để đi ngoài trời",
        "Nông dân nên phun thuốc trừ sâu vào giờ nào hợp lý",
        "Lúc nào thích hợp để bón phân làm vườn",
        "Khoảng thời gian nào tạnh ráo trong 48 giờ tới",
        "Chiều nay có phơi đồ ngoài sân được không",
        "Sáng mai có khô ráo để thu hoạch nông sản không",
        "Giờ nào ít gió và không mưa để phun thuốc BVTV",
        "Trời có khoảng nắng liên tục để phơi cà phê lúa không",
        "Nên giặt đồ và phơi vào khung giờ nào hôm nay",
        "Lúc nào tạnh mưa lâu nhất để đổ bê tông xây dựng",
        "Khung giờ đẹp ít mưa để tổ chức sự kiện ngoài trời",
        "Thời điểm lý tưởng để phun thuốc và làm cỏ vườn cây",
        "Giờ nào chạy bộ hoặc đạp xe không dính mưa",
        "Khoảng tạnh ráo dài nhất từ nay đến ngày mai",
        "Có mấy tiếng khô ráo liên tục hôm nay",
        "Thời tiết chiều nay có phù hợp đi làm đồng không",
        "Lịch tạnh ráo để di chuyển đường dài không dính mưa",
        "Khung giờ nào khô ráo thuận lợi phơi nông sản",
        "phoi do gio nao dep",
        "phun thuoc gio nao tot",
        "khi nao troi tanh rao",
        "khung gio kho rao 48h toi",
        "giat quan ao hom nay phoi dc ko",
        "gio nao ko mua de phoi do",
        "thoi diem phun thuoc tru sau",
        "bon phan luc nao hop ly",
        "thu hoach nong san gio nao",
        "co khoang tanh rao nao ko",
        "chieu nay phoi do dc ko",
        "sang mai co nang de phoi ca phe ko",
        "do be tong ngay mai co bi mua ko",
        "khung gio vang tanh mua",
        "lam vuon phun thuoc gio nao",
        "troi tanh dc may tieng",
        "gio nao thuan tien lam nong",
        "luc nao it gio de xit thuoc",
        "phoi lua phoi nong san hom nay",
        "khoang thoi gian kho rao nhat",
    ],
    "aqi_health": [
        "Chất lượng không khí AQI và tia UV hôm nay",
        "Chỉ số bụi mịn PM2.5 hiện tại có độc hại không",
        "Không khí hôm nay sạch hay ô nhiễm",
        "Chỉ số tia UV trưa nay cao đến mức nào",
        "Hôm nay bụi mịn PM10 và AQI có cao cần đeo khẩu trang không",
        "Người nhạy cảm hô hấp ra ngoài lúc này có an toàn không",
        "Chỉ số AQI khu vực này đang ở mức tốt hay xấu",
        "Tia cực tím hôm nay mấy giờ mạnh nhất",
        "Chất lượng không khí hôm nay có đủ sạch để tập thể dục không",
        "Mức độ ô nhiễm không khí hiện tại là bao nhiêu",
        "Sức khỏe hô hấp và chất lượng không khí hôm nay ra sao",
        "Chỉ số ô nhiễm không khí có ảnh hưởng trẻ nhỏ không",
        "Chỉ số tia UV hôm nay có nguy hiểm cho da không",
        "Cảnh báo tia UV gay gắt vào buổi trưa hôm nay",
        "Nồng độ bụi mịn PM2.5 ngoài đường lúc này",
        "Bầu không khí sáng nay trong lành hay ô nhiễm",
        "Chỉ số UV và khuyến cáo sức khỏe hôm nay",
        "AQI hôm nay bao nhiêu điểm",
        "Hôm nay có khói bụi mịn vượt ngưỡng không",
        "Chỉ số AQI buổi sáng để chạy bộ",
        "chat luong khong khi hom nay",
        "chi so aqi va bui min pm2.5",
        "tia uv hom nay cao ko",
        "khong khi co o nhiem ko",
        "chi so tia cuc tim trua nay",
        "o nhiem aqi co can deo khau trang ko",
        "khong khi sach de tap the duc ko",
        "pm25 bao nhieu",
        "aqi khu vuc nay",
        "khong khi sach hay ban",
        "tia uv may gio cao nhat",
        "bui min pm10 hom nay",
        "o nhiem bui min hom nay",
        "chi so suc khoe khong khi hom nay",
        "nong do pm10 va ozon",
        "muc do o nhiem khong khi",
        "chi so uv muc may",
        "khong khi buoi sang co sach ko",
        "canh bao tia cuc tim hom nay",
        "chat luong khong khi luc nay",
    ],
    "wind_storm": [
        "Hôm nay gió mạnh cấp mấy và có cảnh báo bão không",
        "Tốc độ gió và gió giật cao nhất bao nhiêu km/h",
        "Hướng gió chính hôm nay thổi từ hướng nào",
        "Có tin bão hay áp thấp nhiệt đới nào gần Việt Nam không",
        "Cảnh báo gió mạnh bão lũ chính thức từ NCHMF hôm nay",
        "Gió giật mạnh có nguy hiểm cho cây cối mái tôn không",
        "Gió ngoài trời hôm nay thổi mạnh cấp mấy",
        "Gió mùa đông bắc hay gió tây nam đang hoạt động mạnh",
        "Sức gió hiện tại đo được bao nhiêu km/h",
        "Có cảnh báo dông lốc gió giật cấp 6 cấp 7 không",
        "Tình hình bão và áp thấp trên Biển Đông hiện nay",
        "Bản tin cảnh báo gió giật mạnh và bão từ NCHMF",
        "Gió thổi mạnh không và hướng gió hôm nay thế nào",
        "Chiều nay gió giật tối đa khoảng bao nhiêu km/h",
        "Có nguy cơ lốc xoáy gió giật mạnh hôm nay không",
        "Hướng gió thổi đông nam hay tây bắc",
        "Cơn bão ngoài Biển Đông có ảnh hưởng khu vực này không",
        "Cảnh báo thiên tai bão gió NCHMF mới nhất",
        "Tốc độ gió duy trì và gió giật 24 giờ tới",
        "Gió mùa đông bắc đang về mạnh hay yếu",
        "hom nay gio co manh ko",
        "gio giat bao nhieu km/h",
        "huong gio hom nay",
        "co bao hay ap thap nhiet doi ko",
        "canh bao gio bao nchmf hom nay",
        "gio cap may vay",
        "co dong loc gio giat ko",
        "gio mua dong bac ve chua",
        "ap thap tren bien dong",
        "toc do gio hien tai",
        "chieu nay gio co to ko",
        "gio giat toi da 24h toi",
        "tin bao moi nhat",
        "co canh bao gio giat manh ko",
        "gio thoi huong nao",
        "dong loc gio manh hom nay",
        "gio mua tay nam manh ko",
        "suc gio giat cap bao nhieu",
        "nchmf co canh bao bao gio ko",
        "tinh hinh bao gio o viet nam",
    ],
    "model_consensus": [
        "Độ đồng thuận giữa các mô hình dự báo thế nào",
        "7 mô hình ECMWF ICON GFS dự báo có giống nhau không",
        "Mô hình ECMWF và GFS đang lệch nhau ở điểm nào",
        "Tại sao các mô hình có khoảng dao động dự báo rộng",
        "Hệ thống AI ATMOS hiệu chỉnh từ Vrain và WMO như thế nào",
        "Mức độ tin cậy của các mô hình dự báo hôm nay cao hay thấp",
        "Mô hình nào đang dự báo mưa nhiều nhất và ít nhất",
        "So sánh kết quả giữa ECMWF ICON GFS ACCESS và JMA",
        "Độ phân tán giữa 7 hệ thống dự báo trong 24 giờ tới",
        "Hiệu chỉnh AI địa phương giúp giảm sai số MAE bao nhiêu",
        "Dải xác suất 10 đến 90 phần trăm giữa các mô hình tính thế nào",
        "Kết quả này đã được mô hình AI hiệu chỉnh chưa",
        "Trọng số các mô hình khí tượng tại khu vực này",
        "Kiểm chứng độ chính xác benchmark của 7 mô hình",
        "Các mô hình có đồng thuận về lượng mưa không",
        "GFS và ECMWF có trái ngược nhau không",
        "So sánh dự báo gốc và kết quả AI đã hiệu chỉnh",
        "Độ tin cậy và sai số chuẩn của mô hình hiện tại",
        "Phân tích sự thống nhất giữa các mô hình khí tượng",
        "Sai số MAE của hệ thống hiệu chỉnh đa mô hình",
        "do dong thuan cac mo hinh",
        "ecmwf va gfs du bao sao",
        "7 mo hinh thoi tiet co giong nhau ko",
        "do tin cay cac mo hinh du bao",
        "ai hieu chinh vrain wmo",
        "so sanh ecmwf icon gfs",
        "tai sao cac mo hinh lech nhau",
        "mo hinh nao du bao nhieu nhat",
        "do chinh xac cua 7 mo hinh",
        "dai xac suat 10 90 giua cac mo hinh",
        "kiem chung sai so mo hinh",
        "hieu chinh ai hoat dong sao",
        "trong so cac mo hinh",
        "mo hinh ecmwf du bao sao",
        "gfs va icon lech nhau ko",
        "muc do dong thuan mo hinh",
        "phan tan 7 mo hinh du bao",
        "danh gia do tin cay mo hinh",
        "icon va gem du bao the nao",
        "benchmark sai so cua mo hinh atmos",
    ],
    "week_outlook": [
        "Cuối tuần này thời tiết thế nào",
        "Dự báo thời tiết 7 ngày tới tại đây",
        "Xu hướng thời tiết 3 đến 5 ngày tới ra sao",
        "Dự báo thời tiết ngày mai tại đây",
        "Ngày mai trời nóng hay mát",
        "Ngày kia và mấy ngày tới thời tiết thế nào",
        "Thứ bảy và chủ nhật tuần này trời có mưa không",
        "Thứ hai đến thứ sáu tuần tới thời tiết thế nào",
        "Tuần này ngày nào nắng đẹp nhất, ngày nào mưa to",
        "Nhiệt độ 7 ngày tới có tăng hay giảm mạnh không",
        "Cuối tuần này thời tiết có thuận lợi đi chơi không",
        "Ngày nào mát mẻ nhất trong 7 ngày tới",
        "Cả tuần tới có đợt mưa kéo dài nào không",
        "Dự báo tổng quan tuần này từ thứ hai đến chủ nhật",
        "Khoảng 5 ngày tới trời nắng ráo hay mưa nhiều",
        "Tuần sau trời có trở lạnh hay nắng nóng không",
        "Ngày mốt thời tiết ở đây thế nào",
        "Lịch thời tiết cả tuần tới để sắp xếp công việc",
        "Xu thế nhiệt độ min và max trong 7 ngày tới",
        "Cho tôi xem dự báo dài ngày cả tuần",
        "cuoi tuan nay thoi tiet the nao",
        "du bao 7 ngay toi",
        "thu bay chu nhat co mua ko",
        "tuan nay ngay nao dep nhat",
        "3 ngay toi troi ra sao",
        "5 ngay toi thoi tiet the nao",
        "ngay mai troi the nao",
        "ngay kia thoi tiet the nao",
        "ngay mot thoi tiet sao",
        "ca tuan nay troi the nao",
        "cuoi tuan di choi dc ko",
        "thu 7 nay troi nang hay mua",
        "chu nhat tuan nay the nao",
        "xu huong thoi tiet tuan toi",
        "ngay nao mua nhieu nhat tuan",
        "du bao dai ngay 7 ngay",
        "tuan nay co dot lanh ko",
        "thu hai tuan toi troi the nao",
        "du bao thoi tiet ngay mai",
        "thoi tiet may ngay toi",
    ],
    "outfit_advice": [
        "Hôm nay nên mặc gì cho phù hợp thời tiết",
        "Chiều nay ra đường có cần mang áo mưa hay ô dù không",
        "Sáng mai mặc áo khoác mỏng hay áo ấm dày",
        "Có cần đội mũ nón bôi kem chống nắng khi ra ngoài không",
        "Nên mặc đồ thoáng mát hay giữ ấm vào buổi tối",
        "Gợi ý trang phục đi làm và đi học hôm nay",
        "Đi chơi tối nay có cần mang áo len hoặc áo gió không",
        "Trời này mặc áo phông quần dài có ổn không",
        "Ngày mai đi du lịch cần chuẩn bị quần áo gì",
        "Có cần đem theo áo mưa dù che mưa phòng hờ không",
        "Ra đường lúc này nên mang giày gì để tránh ướt",
        "Tư vấn trang phục phù hợp thời tiết hôm nay",
        "Đêm nay ngủ có cần mặc đồ ấm đắp chăn dày không",
        "Bé đi học sáng nay nên mặc quần áo gì",
        "Có cần áo chống nắng và kính râm trưa nay không",
        "Nên mặc váy hay quần áo dài tay thì hợp thời tiết này",
        "Chạy xe máy đường xa hôm nay nên mặc áo gió không",
        "Trời này mặc mấy lớp áo thì vừa đủ ấm",
        "Mặc đồ gì đi dạo phố tối nay",
        "Chuẩn bị trang phục và vật dụng mang theo hôm nay",
        "hom nay mac gi",
        "nen mac gi hom nay",
        "chieu nay co can mang ao mua ko",
        "co can dem o du ko",
        "sang mai co can mac ao khoac ko",
        "toi nay di choi mac gi",
        "co can ao chong nang ko",
        "tu van trang phuc hom nay",
        "ngay mai mac ao am hay ao mong",
        "di lam mac gi cho hop thoi tiet",
        "dem nay troi co can dap chan ko",
        "ra duong can mang ao mua ko",
        "chay xe may nen mac ao gio ko",
        "co can boi kem chong nang ko",
        "mac do gi cho mat me",
        "chuan bi quan ao gi ngay mai",
        "mang ao mua theo ko",
        "mac ao khoac mong du am chua",
        "goi y mac do hom nay",
        "mac trang phuc gi hom nay",
    ],
    "external_city": [
        "Thời tiết Hà Nội hôm nay và 3 ngày tới thế nào?",
        "Ở Hà Nội bây giờ bao nhiêu độ",
        "Thời tiết Sài Gòn Thành phố Hồ Chí Minh bây giờ thế nào",
        "Thành phố Hồ Chí Minh hôm nay có mưa không",
        "Ở Đà Lạt hôm nay có mưa và lạnh không",
        "Thời tiết Đà Lạt cuối tuần này bao nhiêu độ",
        "Thời tiết Đà Nẵng hôm nay và ngày mai thế nào",
        "Ở Đà Nẵng bây giờ nắng hay mưa",
        "Thời tiết Cần Thơ và miền Tây hôm nay ra sao",
        "Ở Cần Thơ hôm nay bao nhiêu độ",
        "Thời tiết Buôn Ma Thuột Đắk Lắk hiện tại",
        "Ở Buôn Ma Thuột hôm nay có mưa không",
        "Ở Huế và Hội An hôm nay thời tiết thế nào",
        "Thời tiết thành phố Huế bây giờ",
        "Thời tiết Hải Phòng Quảng Ninh Hạ Long",
        "Ở Sapa Lào Cai bây giờ nhiệt độ bao nhiêu",
        "Thời tiết Sapa hôm nay có lạnh không",
        "Thời tiết Phú Quốc hôm nay nắng hay mưa",
        "Ở Nha Trang hôm nay thời tiết thế nào",
        "Thời tiết Tokyo Nhật Bản hôm nay thế nào",
        "Ở Tokyo bây giờ bao nhiêu độ",
        "Thời tiết Seoul Hàn Quốc hôm nay thế nào",
        "Thời tiết Bangkok Thái Lan và Singapore hôm nay",
        "Ở London Paris New York hôm nay bao nhiêu độ",
        "Thời tiết Vũng Tàu hôm nay có mưa không",
        "Kiểm tra giùm thời tiết ở Vũng Tàu bây giờ",
        "Xem giúp thời tiết thành phố Pleiku Gia Lai",
        "thoi tiet ha noi hom nay",
        "sai gon bay gio may do",
        "da lat hom nay co lanh ko",
        "thoi tiet da nang 3 ngay toi",
        "buon ma thuot hom nay co mua ko",
        "thoi tiet nha trang",
        "o phu quoc troi nang hay mua",
        "sapa bay gio bao nhieu do",
        "thoi tiet hue ngay mai",
        "hai phong quang ninh hom nay",
        "can tho hom nay the nao",
        "vung tau co mua ko",
        "tokyo hom nay may do",
        "thoi tiet seoul han quoc",
        "bangkok singapore hom nay",
        "london paris thoi tiet sao",
        "check thoi tiet ha noi",
        "xem thoi tiet o tp hcm",
        "o gia lai kon tum hom nay",
    ],
    "marine_wave": [
        "Sóng biển khu vực này hoặc Nha Trang cao bao nhiêu?",
        "Độ cao sóng biển và chu kỳ sóng hôm nay thế nào",
        "Tình hình biển động ngoài khơi Vũng Tàu và Phú Quốc",
        "Hôm nay tàu cá ra khơi đánh bắt có an toàn không",
        "Sóng biển ở Hoàng Sa và Trường Sa cao mấy mét",
        "Có sóng lớn biển động mạnh ngoài khơi không",
        "Tình hình sóng biển và dòng chảy đại dương hôm nay",
        "Sóng biển Nha Trang Quy Nhơn có êm để tắm biển không",
        "Chơi lướt sóng chèo SUP ngoài biển hôm nay ổn không",
        "Tàu cao tốc ra đảo Phú Quý Côn Đảo Lý Sơn có chạy không",
        "Cảnh báo sóng lớn gió giật trên biển Đông",
        "Ngoài biển hôm nay êm hay sóng to",
        "Chiều cao sóng cực đại ngoài khơi trong 24 giờ tới",
        "Ngư dân đi biển đánh bắt xa bờ cần chú ý sóng cấp mấy",
        "Thông số marine độ cao sóng biển và hướng sóng",
        "Tình trạng sóng gió ngoài bờ biển Đà Nẵng",
        "Biển Mũi Né Phan Thiết hôm nay sóng cao bao nhiêu",
        "Sóng biển và thủy triều vùng ven biển hôm nay",
        "Mặt biển ngoài khơi hôm nay lặng hay động",
        "Sóng biển ngoài khơi Vịnh Bắc Bộ cao mấy mét",
        "song bien cao bao nhieu",
        "tinh hinh song bien nha trang",
        "bien co dong ko ra khoi dc ko",
        "song bien phu quoc vung tau",
        "hoang sa truong sa song may met",
        "hom nay tam bien duoc ko",
        "tau ra dao ly son phu quy",
        "song bien da nang quy nhon",
        "chieu cao song va chu ky song bien",
        "bien dong cap may",
        "ngu dan danh bat ngoai khoi",
        "song lon tren bien dong",
        "thoi tiet bien hom nay",
        "bien mui ne song to ko",
        "song bien cang hai phong",
        "kiem tra song bien luc nay",
        "huong song bien va do cao song",
        "du lich bien dao hom nay",
        "bien co em ko",
        "du bao marine song bien",
    ],
    "quake_disaster": [
        "Gần đây có động đất nào ở Việt Nam hay khu vực lân cận không",
        "Kiểm tra dữ liệu động đất mới nhất từ USGS",
        "Hôm nay có rung chấn động đất hay dư chấn nào không",
        "Thông tin động đất ở Kon Tum Quảng Nam hay Tây Bắc",
        "Trận động đất mạnh nhất thế giới 24 giờ qua ở đâu",
        "Có cảnh báo sóng thần sau trận động đất vừa rồi không",
        "Động đất độ lớn bao nhiêu độ Richter mới xảy ra",
        "Tình hình địa chấn khu vực Đông Nam Á hôm nay",
        "Kiểm tra chấn tâm và độ sâu động đất mới nhất",
        "Vừa thấy rung nhẹ, có trận động đất nào gần đây không",
        "Danh sách các trận động đất M4.5 trở lên mới nhất",
        "Dư chấn quanh thủy điện Sông Tranh hoặc Kon Plông",
        "Báo cáo địa chấn USGS hôm nay",
        "Cập nhật các trận động đất mới ghi nhận toàn cầu",
        "Trận động đất ở Nhật Bản hay Indonesia hôm nay",
        "dong dat moi nhat hom nay",
        "co dong dat gan day ko",
        "du lieu dong dat usgs",
        "co rung chan dong dat o kon tum ko",
        "tran dong dat bao nhieu do richter",
        "canh bao song than sau dong dat",
        "kiem tra tin dong dat",
        "dia chan dong nam a hom nay",
        "co du chan nao vua xay ra ko",
        "dong dat manh nhat 24h qua",
        "tin tuc dong dat viet nam",
        "usgs co ghi nhan dong dat ko",
        "thien tai dong dat moi nhat",
        "dong dat o nhat ban indonesia",
        "vua bi rung nha co phai dong dat ko",
    ],
    "wiki_knowledge": [
        "La Niña là gì và ảnh hưởng thời tiết Việt Nam thế nào?",
        "El Niño là gì và gây hạn hán ra sao",
        "Hiện tượng ENSO tác động thế nào đến mùa mưa bão",
        "Áp thấp nhiệt đới là gì và hình thành như thế nào",
        "Giải thích khái niệm điểm sương dew point là gì",
        "Chỉ số tia UV là gì và thang đo phân cấp như thế nào",
        "Bụi mịn PM2.5 là gì và vì sao gây hại phổi",
        "Hiệu ứng Föhn gió Lào khô nóng là hiện tượng gì",
        "Gió mùa Đông Bắc và gió mùa Tây Nam là gì",
        "Mực nước báo động 1 2 3 trong thủy văn nghĩa là gì",
        "Hệ thống GloFAS là gì và hoạt động ra sao",
        "Dải hội tụ nhiệt đới ITCZ là gì",
        "Tại sao có hiện tượng nồm ẩm ở miền Bắc",
        "Mưa đá là gì và hình thành trong điều kiện nào",
        "Hiện tượng nghịch nhiệt là gì",
        "Khái niệm áp suất khí quyển hPa là gì",
        "Tầng đẳng áp 850 hPa trong khí tượng nghĩa là gì",
        "Định nghĩa lượng mưa vừa mưa to mưa rất to là gì",
        "Hiện tượng sương mù bức xạ và sương mù bình lưu là gì",
        "Khái niệm chỉ số nóng bức Heat Index là gì",
        "la nina la gi",
        "el nino la gi",
        "giai thich hien tuong enso",
        "diem suong dew point la gi",
        "pm2.5 la gi",
        "gio lao hieu ung fohn la gi",
        "ap thap nhiet doi la gi",
        "dai hoi tu nhiet doi la gi",
        "tai sao lai co nom am",
        "mua da hinh thanh nhu the nao",
        "chi so tia uv la gi",
        "nghich nhiet la gi",
        "tang 850 hpa la gi",
        "glofas la gi",
        "bao hinh thanh nhu the nao",
        "dinh nghia mua to mua rat to",
        "tra cuu kien thuc khi tuong",
        "giai thich hien tuong thoi tiet",
        "khoa hoc khi tuong thuy van",
        "giai thich khái niem thoi tiet",
    ],
    "greeting_help": [
        "Xin chào trợ lý ATMOS",
        "Chào bạn, bạn là ai và làm được những gì",
        "Trợ lý AI tự xây dựng hoạt động như thế nào",
        "Trợ lý AI này có miễn phí và không cần API key không",
        "Hướng dẫn tôi cách hỏi trợ lý hiệu quả",
        "Bạn có thể tra cứu những loại dữ liệu nào",
        "Cảm ơn bạn rất nhiều nhé",
        "Tuyệt vời, cảm ơn trợ lý nhiều",
        "Tôi muốn biết danh sách các tính năng của trợ lý",
        "Chào buổi sáng trợ lý AI",
        "Hello chào bạn nhé",
        "Bạn trả lời nhanh thật đấy, cảm ơn nhé",
        "Tôi có cần nhập khóa Gemini mới dùng được trợ lý không",
        "Trợ lý có xem được thời tiết tỉnh khác và sông suối không",
        "Cần trợ giúp cách sử dụng trợ lý thời tiết",
        "xin chao",
        "chao ban",
        "ban la ai",
        "ban lam duoc gi",
        "huong dan su dung tro ly",
        "cam on ban nhe",
        "cam on nhieu",
        "tro ly nay mien phi ha",
        "ko can api key dung ko",
        "hello tro ly",
        "chao buoi sang",
        "chao buoi toi",
        "giup toi voi",
        "tinh nang cua tro ly",
        "thanks nhieu nha",
    ],
}


def build_features_and_vocab(texts: List[str], min_df: int = 2, max_features: int = 1200):
    """Xây từ điển và ma trận TF-IDF chuẩn hóa L2 giống 100% logic JS."""
    docs_counts = [extract_ngrams(normalize_vi_text(t)) for t in texts]
    df_counter: Counter = Counter()
    for c in docs_counts:
        for k in c.keys():
            df_counter[k] += 1

    kept = [(term, df) for term, df in df_counter.items() if df >= min_df]
    kept.sort(key=lambda item: (-item[1], item[0]))
    kept = kept[:max_features]
    kept.sort(key=lambda item: item[0])

    vocab = [term for term, _ in kept]
    term_to_idx = {term: idx for idx, term in enumerate(vocab)}
    n_docs = len(texts)
    idf = np.array(
        [math.log((n_docs + 1.0) / (df + 1.0)) + 1.0 for _, df in kept],
        dtype=np.float64,
    )

    rows, cols, vals = [], [], []
    for r, c in enumerate(docs_counts):
        row_indices = []
        row_weights = []
        for term, tf in c.items():
            idx = term_to_idx.get(term)
            if idx is not None:
                w = (1.0 + math.log(float(tf))) * idf[idx]
                row_indices.append(idx)
                row_weights.append(w)
        if row_weights:
            norm = math.sqrt(sum(w * w for w in row_weights))
            if norm > 0.0:
                for idx, w in zip(row_indices, row_weights):
                    rows.append(r)
                    cols.append(idx)
                    vals.append(w / norm)

    mat = csr_matrix((vals, (rows, cols)), shape=(n_docs, len(vocab)), dtype=np.float64)
    return vocab, term_to_idx, idf, mat


def transform_with_vocab(texts: List[str], term_to_idx: Dict[str, int], idf: np.ndarray) -> csr_matrix:
    """Biến đổi tập văn bản mới dựa trên từ điển và IDF đã khớp."""
    rows, cols, vals = [], [], []
    for r, t in enumerate(texts):
        c = extract_ngrams(normalize_vi_text(t))
        row_indices = []
        row_weights = []
        for term, tf in c.items():
            idx = term_to_idx.get(term)
            if idx is not None:
                w = (1.0 + math.log(float(tf))) * idf[idx]
                row_indices.append(idx)
                row_weights.append(w)
        if row_weights:
            norm = math.sqrt(sum(w * w for w in row_weights))
            if norm > 0.0:
                for idx, w in zip(row_indices, row_weights):
                    rows.append(r)
                    cols.append(idx)
                    vals.append(w / norm)
    return csr_matrix((vals, (rows, cols)), shape=(len(texts), len(term_to_idx)), dtype=np.float64)


def decision_to_sigmoid(decision_mat: np.ndarray) -> np.ndarray:
    """Tính xác suất Sigmoid độc lập theo từng lớp (khớp 1:1 với JS)."""
    clipped = np.clip(decision_mat, -30.0, 30.0)
    return 1.0 / (1.0 + np.exp(-clipped))


def run_cv(intents: List[str], texts: List[str], labels: np.ndarray, c_reg: float = 20.0) -> Tuple[float, float]:
    """Đánh giá 5-fold Stratified CV (fit vocab sạch bên trong từng fold, không rò rỉ dữ liệu)."""
    skf = StratifiedKFold(n_splits=5, shuffle=True, random_state=42)
    top1_hits = 0
    top2_hits = 0
    total = len(texts)

    for train_idx, val_idx in skf.split(texts, labels):
        tr_texts = [texts[i] for i in train_idx]
        va_texts = [texts[i] for i in val_idx]
        y_tr = labels[train_idx]
        y_va = labels[val_idx]

        _, term_to_idx, idf, x_tr = build_features_and_vocab(tr_texts, min_df=2, max_features=1200)
        x_va = transform_with_vocab(va_texts, term_to_idx, idf)

        clf = OneVsRestClassifier(
            LogisticRegression(C=c_reg, l1_ratio=1.0, max_iter=1500, solver="liblinear", random_state=42)
        )
        clf.fit(x_tr, y_tr)
        probs = decision_to_sigmoid(clf.decision_function(x_va))

        for i in range(len(va_texts)):
            order = np.argsort(-probs[i])
            if int(order[0]) == int(y_va[i]):
                top1_hits += 1
            if int(y_va[i]) in (int(order[0]), int(order[1])):
                top2_hits += 1

    return 100.0 * top1_hits / total, 100.0 * top2_hits / total


def simulate_js_predict(model_json: dict, raw_text: str) -> np.ndarray:
    """Mô phỏng chính xác 100% logic suy luận sẽ chạy trong trình duyệt JS."""
    norm = normalize_vi_text(raw_text)
    counts = extract_ngrams(norm)
    vocab = model_json["vocab"]
    idf = model_json["idf"]
    term_to_idx = {term: idx for idx, term in enumerate(vocab)}

    vec = {}
    sq_sum = 0.0
    for term, tf in counts.items():
        idx = term_to_idx.get(term)
        if idx is not None:
            w = (1.0 + math.log(float(tf))) * float(idf[idx])
            vec[idx] = w
            sq_sum += w * w

    inv_norm = (1.0 / math.sqrt(sq_sum)) if sq_sum > 0.0 else 0.0

    probs = []
    for cls in model_json["classes"]:
        z = float(cls["b"])
        flat_w = cls["w"]
        if inv_norm > 0.0:
            for k in range(0, len(flat_w), 2):
                idx = int(flat_w[k])
                val = vec.get(idx)
                if val is not None:
                    z += (val * inv_norm) * float(flat_w[k + 1])
        p = 1.0 / (1.0 + math.exp(-max(-30.0, min(30.0, z))))
        probs.append(p)
    return np.array(probs, dtype=np.float64)


def main() -> None:
    intents = list(INTENT_CORPUS.keys())
    texts: List[str] = []
    labels_list: List[int] = []

    for c_idx, intent in enumerate(intents):
        seen_norm = set()
        for sample in INTENT_CORPUS[intent]:
            norm = normalize_vi_text(sample)
            if norm and norm not in seen_norm:
                seen_norm.add(norm)
                texts.append(sample)
                labels_list.append(c_idx)

    labels = np.array(labels_list, dtype=np.int32)
    c_reg = 20.0

    cv_acc_pct, cv_top2_pct = run_cv(intents, texts, labels, c_reg=c_reg)
    print(f"[CV 5-fold Stratified] samples={len(texts)}, intents={len(intents)}")
    print(f"  -> Top-1 CV Accuracy: {cv_acc_pct:.2f}%")
    print(f"  -> Top-2 CV Accuracy: {cv_top2_pct:.2f}%")

    # Huấn luyện mô hình cuối trên toàn bộ tập dữ liệu sạch (L1 sparse -> gọn < 50 KB, khớp JS < 1e-3)
    vocab, term_to_idx, idf, x_all = build_features_and_vocab(texts, min_df=2, max_features=1200)
    clf = OneVsRestClassifier(
        LogisticRegression(C=c_reg, l1_ratio=1.0, max_iter=1500, solver="liblinear", random_state=42)
    )
    clf.fit(x_all, labels)

    # Lưu trọng số khác 0 dạng phẳng [idx, w, idx, w, ...] với 4 chữ số thập phân (< 50 KB)
    prune_eps = 0.001
    classes_payload = []
    total_nonzero = 0
    for c_idx, intent in enumerate(intents):
        est = clf.estimators_[c_idx]
        coef = est.coef_[0]
        intercept = round(float(est.intercept_[0]), 4)
        flat_w: List[float | int] = []
        for f_idx, w_val in enumerate(coef):
            if abs(w_val) >= prune_eps:
                flat_w.append(int(f_idx))
                flat_w.append(round(float(w_val), 4))
                total_nonzero += 1
        classes_payload.append({
            "intent": intent,
            "b": intercept,
            "w": flat_w,
        })

    model_payload = {
        "name": "ATMOS-MetLM v1",
        "architecture": "TF-IDF (Word 1-2g + CharWB 3-4g) + OvR L1 Logistic Regression",
        "trainedSamples": len(texts),
        "numIntents": len(intents),
        "vocabSize": len(vocab),
        "nonZeroWeights": total_nonzero,
        "cvAccPct": round(cv_acc_pct, 2),
        "cvTop2AccPct": round(cv_top2_pct, 2),
        "shorthandRules": [[pat, repl] for pat, repl in SHORTHAND_REPLACEMENTS],
        "vocab": vocab,
        "idf": [round(float(x), 4) for x in idf],
        "classes": classes_payload,
    }

    # Kiểm tra độ khớp xác suất giữa sklearn (float64 đầy đủ) và JS lượng tử hóa + cắt tỉa
    probe_queries = [
        "Chiều nay có mưa không và mặc gì?",
        "Phun thuốc hoặc phơi đồ giờ nào đẹp?",
        "Các con sông quanh đây và nguy cơ lũ thế nào?",
        "thoi tiet ha noi 3 ngay toi",
        "song bien nha trang cao bao nhieu",
        "la nina la gi va anh huong vn",
        "aqi bui min pm2.5 va tia uv",
        "co dong dat nao gan day ko",
    ]
    sk_probs = decision_to_sigmoid(clf.decision_function(transform_with_vocab(probe_queries, term_to_idx, idf)))
    max_diff = 0.0
    for i, q in enumerate(probe_queries):
        js_p = simulate_js_predict(model_payload, q)
        diff = float(np.max(np.abs(sk_probs[i] - js_p)))
        max_diff = max(max_diff, diff)
        top2 = np.argsort(-js_p)[:2]
        print(
            f"  [Probe] {q!r} -> {intents[top2[0]]} ({js_p[top2[0]]:.3f}), "
            f"{intents[top2[1]]} ({js_p[top2[1]]:.3f}) | max_diff={diff:.6f}"
        )

    model_payload["pyJsMaxProbDiff"] = round(max_diff, 6)

    OUT_PATH.parent.mkdir(parents=True, exist_ok=True)
    raw_json = json.dumps(model_payload, ensure_ascii=False, separators=(",", ":"))
    OUT_PATH.write_text(raw_json, encoding="utf-8")
    size_kb = len(raw_json.encode("utf-8")) / 1024.0
    print(f"[Saved] {OUT_PATH} -> {size_kb:.2f} KB | vocab={len(vocab)} | nz={total_nonzero} | max_prob_diff={max_diff:.6f}")

    assert cv_acc_pct >= 88.0, f"CV Top-1 quá thấp: {cv_acc_pct:.2f}% < 88%"
    assert cv_top2_pct >= 95.0, f"CV Top-2 quá thấp: {cv_top2_pct:.2f}% < 95%"
    assert max_diff < 1e-3, f"Sai lệch Python-vs-JS vượt ngưỡng: {max_diff}"
    assert size_kb < 100.0, f"Dung lượng vượt ngưỡng 100 KB: {size_kb:.2f} KB"


if __name__ == "__main__":
    main()
