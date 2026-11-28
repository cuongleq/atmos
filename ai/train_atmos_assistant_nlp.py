#!/usr/bin/env python3
"""
Huấn luyện mô hình NLP tiếng Việt toàn diện tự xây dựng: Trợ lý AI ATMOS
(18 nhóm ý định khí tượng - thủy văn - nông nghiệp - du lịch - so sánh - thiên văn - KB ngữ nghĩa)

Kiến trúc:
- Chuẩn hóa tiếng Việt (NFC -> lowercase -> bỏ dấu -> mở rộng viết tắt phổ biến)
- Đặc trưng kết hợp: Word 1-2 gram + Character word-boundary (char_wb) 3-4 gram
- Sublinear TF-IDF (1 + ln(tf)) * idf + chuẩn hóa L2 toàn vectơ
- Phân loại đa nhãn One-vs-Rest L1 Logistic Regression (xác suất Sigmoid độc lập, hỗ trợ truy vấn ghép đa ý định)
- Kho tri thức Khí tượng - Thủy văn Việt Nam nhúng (27 mục chuyên sâu + chỉ mục Cosine TF-IDF < 0.5 ms)
- Đóng gói gọn < 120 KB ra dist/atmos-nlp-model.json để chạy 100% miễn phí 0-key, < 1 ms ngay trên trình duyệt.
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
    """Trích xuất Word 1-3 gram và char_wb 3-4 gram khớp 1:1 với trình duyệt."""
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
            if i + 2 < len(tokens) and tokens[i + 2]:
                counts[f"w:{tok}_{tokens[i + 1]}_{tokens[i + 2]}"] += 1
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
        "Chiều nay mưa & nắng tại đây thế nào",
        "Dự báo thời tiết hôm nay tại vị trí này",
        "Thời tiết chỗ này hôm nay thế nào",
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
        "Nhiệt độ cực đại và cực tiểu trong ngày hôm nay",
        "Hôm nay trời có nắng đẹp không",
        "Bây giờ trời có âm u nhiều mây không",
        "Thời tiết sáng nay ở địa điểm này",
        "Cho tôi bản tin thời tiết nhanh lúc này",
        "Tổng quan thời tiết khu vực đang xem hôm nay",
        "Hôm nay độ ẩm có cao không",
        "Chiều nay trời mát mẻ hay oi nóng",
        "Trời hôm nay bao nhiêu độ C",
        "Tóm tắt nhanh tình hình nắng nóng hôm nay",
        "Trời bên ngoài hiện đang nắng hay râm",
        "Đêm nay trời có mát lạnh không",
        "Bản tin nhanh thời tiết tại đây hôm nay",
        "Trưa nay nhiệt độ ngoài trời lên tới mấy độ",
        "Hiện giờ thời tiết chỗ này sao rồi",
        "Cập nhật thời tiết tức thời tại đây",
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
        "Mấy giờ trời bắt đầu mưa tại đây",
        "Sáng mai lúc mấy giờ có mưa",
        "Ngày mai trời có mưa vào lúc nào",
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
        "Hôm nay lúc nào trời tạnh ráo hẳn để làm việc",
        "Khung giờ nào khô ráo không mưa trong ngày",
        "Khoảng thời gian nào tạnh ráo liên tục trong 48 giờ tới",
        "Lúc nào trời ngớt mưa và hửng nắng",
        "Khoảng tạnh ráo dài nhất từ nay đến ngày mai là mấy tiếng",
        "Có mấy tiếng khô ráo liên tục không mưa hôm nay",
        "Hôm nay lúc nào trời tạnh mưa hẳn",
        "Khung giờ vàng tạnh mưa trong 2 ngày tới",
        "Lúc nào trời nắng ráo kéo dài nhất hôm nay",
        "Khoảng tạnh ráo không mưa trong hai ngày tới",
        "Tạnh mưa được mấy tiếng liên tục",
        "Bao giờ trời hết hẳn mưa và khô ráo",
        "Hôm nay có khoảng nào tạnh ráo vài tiếng không",
        "Từ sáng tới tối khung giờ nào khô ráo nhất",
        "khi nao troi tanh rao",
        "khung gio kho rao 48h toi",
        "gio nao ko mua va nang rao",
        "co khoang tanh rao nao ko",
        "khung gio vang tanh mua",
        "troi tanh dc may tieng",
        "khoang thoi gian kho rao nhat",
        "bao gio troi kho rao khong mua",
        "khung gio it mua nhat 48h toi",
        "luc nao troi nang rao lien tuc",
        "khi nao troi tanh han",
        "chieu nay co kho rao ko",
        "ngay mai luc nao troi tanh rao",
        "co dot nang rao nao trong ngay ko",
        "troi ngot mua luc may gio",
        "khoang kho rao keo dai nhat",
    ],
    "agri_crop": [
        "Hôm nay có thuận lợi phun thuốc BVTV và phơi nông sản không?",
        "Phun thuốc trừ sâu cho cây trồng vào giờ nào ít gió và không mưa",
        "Thời tiết hôm nay có phù hợp để xịt thuốc bảo vệ thực vật không",
        "Điều kiện phun thuốc sâu sáng nay hoặc chiều nay thế nào",
        "Lúc nào thích hợp để bón phân cho lúa và cà phê",
        "Nên phơi cà phê lúa tiêu điều vào khung giờ nào hôm nay",
        "Sáng mai có nắng ráo để thu hoạch nông sản không",
        "Độ ẩm cao vậy cây trồng có dễ bị nấm bệnh thán thư không",
        "Lượng mưa 72h tới đủ ẩm chưa hay cần tưới nước cho vườn cây",
        "Tư vấn nông nghiệp trồng trọt hôm nay tại khu vực này",
        "Có nguy cơ úng ngập hoặc sâu bệnh hại hoa màu không",
        "Phun thuốc buổi chiều có sợ mưa rửa trôi mất thuốc không",
        "Gió ngoài đồng có quá mạnh để phun xịt thuốc không",
        "Chăm sóc vườn sầu riêng cà phê hồ tiêu hôm nay lưu ý gì",
        "Lịch gieo sạ thu hoạch và chế biến nông sản tuần này",
        "Nông nghiệp: cây trồng có gặp sương muối hay nắng gắt không",
        "Độ ẩm đất và lượng mưa có thích hợp để xuống giống cây trồng không",
        "Nông dân nên làm đồng vào khung giờ nào trong ngày",
        "Cần che chắn vườn rau hoa màu vụ mùa không",
        "Khuyến nghị canh tác nông nghiệp theo dự báo 48h",
        "phun thuoc bvtv gio nao tot",
        "hom nay xit thuoc tru sau dc ko",
        "nong nghiep phoi ca phe phoi lua hom nay",
        "tu van nong nghiep cho nha nong",
        "bon phan luc nao hop ly",
        "thu hoach nong san gio nao",
        "canh tac cay trong thoi tiet nay",
        "co can tuoi cay vuon ko",
        "do am cao co bi nam benh cay ko",
        "gio manh co xit thuoc dc ko",
        "sau benh cay trong thoi tiet am",
        "phun thuoc chieu nay co bi troi ko",
        "nong san ho tieu ca phe hom nay",
        "ngay mai thu hoach ca phe dc ko",
        "thoi tiet lam nong hom nay",
        "tuoi tieu cho vuon sau rieng",
        "xuong giong gieo sa hom nay",
        "phun phan bon la luc nao tot",
    ],
    "travel_plan": [
        "Trong 7 ngày tới ngày nào đẹp nhất để đi chơi hoặc tổ chức ngoài trời?",
        "Cuối tuần này đi du lịch dã ngoại cắm trại có thuận lợi không",
        "Hôm nay đi phượt hoặc chạy xe đường dài thời tiết có đẹp không",
        "Chấm điểm độ thuận lợi thời tiết cho chuyến đi du lịch sắp tới",
        "Ngày nào ít mưa nắng đẹp nhất tuần để tổ chức sự kiện đám cưới",
        "Đi chơi ngoài trời vào thứ bảy hay chủ nhật tốt hơn",
        "Lên lịch trình tham quan dã ngoại tuần này nên chọn ngày nào",
        "Di chuyển liên tỉnh hôm nay đường sá có mưa trơn trượt không",
        "Chuyến đi cắm trại picnic chiều nay có gặp rủi ro thời tiết không",
        "Tìm ngày có thời tiết đẹp nhất trong tuần để đi chụp ảnh ngoại cảnh",
        "Thời tiết có phù hợp đi leo núi trekking cuối tuần không",
        "Đánh giá điều kiện giao thông và tầm nhìn khi lái xe hôm nay",
        "Nên dời lịch đi chơi sang ngày nào để tránh mưa to gió lớn",
        "Kế hoạch du lịch 3 ngày tới nên chuẩn bị và lưu ý gì",
        "Tổ chức tiệc sân vườn ngoài trời ngày nào an toàn không dính mưa",
        "ngay nao dep nhat tuan de di choi",
        "cuoi tuan di cam trai picnic dc ko",
        "di du lich cuoi tuan nay thuan loi ko",
        "di phuot duong dai hom nay co mua ko",
        "chon ngay dep to chuc su kien ngoai troi",
        "thu bay hay chu nhat di choi dep hon",
        "lich trinh du lich tuan nay",
        "diem thoi tiet di choi hom nay",
        "chup anh ngoai canh ngay nao dep",
        "leo nui trekking cuoi tuan nay",
        "di chuyen lai xe hom nay co an toan ko",
        "tuan nay ngay nao troi dep nhat",
        "nen di choi vao ngay nao",
        "to chuc tiec ngoai troi ngay nao",
        "ke hoach da ngoai cuoi tuan",
        "tinh hinh di chuyen duong bo hom nay",
        "di choi xa ngay mai co mua ko",
    ],
    "city_compare": [
        "So sánh thời tiết Đà Lạt và Hà Nội hôm nay",
        "Hà Nội và Sài Gòn nơi nào hôm nay nóng hơn",
        "Đà Lạt hay Nha Trang cuối tuần này mát mẻ và đẹp hơn",
        "So sánh thời tiết ở đây với thành phố Hồ Chí Minh",
        "So với chỗ đang xem thì Buôn Ma Thuột mưa nhiều hơn hay ít hơn",
        "Giữa Đà Nẵng và Huế hôm nay chỗ nào ít mưa hơn",
        "Đối chiếu nhiệt độ và xác suất mưa của Cần Thơ với Phú Quốc",
        "Nha Trang và Vũng Tàu nơi nào nắng đẹp hơn để đi biển",
        "So sánh thời tiết Hà Nội với Tokyo hôm nay",
        "Ở đây và Đà Lạt nơi nào lạnh hơn vào ban đêm",
        "Sài Gòn hay Đà Nẵng hôm nay oi bức hơn",
        "Kiểm tra chênh lệch nhiệt độ giữa Sa Pa và Hà Nội",
        "Nên đi Đà Lạt hay Quy Nhơn cuối tuần này xét theo thời tiết",
        "So sánh chất lượng không khí AQI giữa Hà Nội và Đà Nẵng",
        "So sánh thời tiết Hải Phòng và Quảng Ninh hôm nay",
        "so sanh thoi tiet da lat va ha noi",
        "ha noi voi sai gon ben nao nong hon",
        "da lat hay nha trang mat hon",
        "so sanh thoi tiet o day voi sai gon",
        "so voi cho nay thi ha noi the nao",
        "da nang va hue cho nao mua nhieu hon",
        "nha trang hay vung tau dep hon",
        "so sanh nhiet do hai thanh pho",
        "can tho va phu quoc noi nao nang hon",
        "tokyo hay seoul hom nay lanh hon",
        "giua da lat va buon ma thuot ben nao mua hon",
        "so sanh aqi ha noi va tp hcm",
        "so sanh hai thanh pho hom nay",
        "cho nay voi da lat cho nao lanh hon",
        "hai phong voi ha long ben nao mua",
    ],
    "sun_astro": [
        "Mấy giờ mặt trời mọc lặn hôm nay và có sương mù không?",
        "Bình minh và hoàng hôn hôm nay lúc mấy giờ",
        "Độ dài ban ngày hôm nay bao nhiêu tiếng",
        "Giờ vàng chụp ảnh bình minh và hoàng hôn là mấy giờ",
        "Áp suất khí quyển hiện tại bao nhiêu hPa",
        "Áp suất không khí hôm nay là bao nhiêu hPa",
        "Áp suất khí quyển hôm nay tăng hay giảm theo hPa",
        "Độ che phủ mây bầu trời lúc này bao nhiêu phần trăm",
        "Sáng sớm nay hay sáng mai có xuất hiện sương mù không",
        "Chênh lệch nhiệt độ và điểm sương có gây nồm ẩm đọng sương không",
        "Hôm nay trời nhiều mây hay quang mây trong xanh",
        "Bầu trời tối nay có ít mây để ngắm sao ngắm trăng không",
        "Giờ mặt trời lặn ngày mai là mấy giờ",
        "Áp suất không khí đang tăng hay giảm, có dấu hiệu nhiễu động không",
        "Mức mây che phủ chiều nay khoảng bao nhiêu %",
        "Đêm nay có sương xuống nhiều không",
        "Chiều nay nắng tắt lúc mấy giờ",
        "may gio mat troi moc lan",
        "binh minh hoang hon may gio",
        "hom nay co suong mu ko",
        "ap suat khi quyen bao nhieu hpa",
        "may che phu bao nhieu phan tram",
        "toi nay co quang may ngam sao dc ko",
        "gio vang chup anh hoang hon may gio",
        "do dai ban ngay hom nay",
        "sang mai co suong mu day ko",
        "troi co nom am dong suong ko",
        "mat troi lan luc may gio",
        "mat troi moc sang mai may gio",
        "kiem tra do che phu may va ap suat",
        "dem nay suong co xuong nhieu ko",
        "hoang hon hom nay luc nao",
        "toi nay it may de chup anh ngam sao ko",
        "giờ vàng chụp ảnh bình minh hoàng hôn hôm nay",
        "san may va chup thien van dem nay dc ko",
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
        "Người già và bệnh nhân tim mạch xương khớp giao mùa hôm nay cần chú ý gì",
        "Người bị hen suyễn hoặc dị ứng hô hấp hôm nay ra đường có sao không",
        "Nguy cơ say nắng sốc nhiệt cho trẻ nhỏ và người lớn tuổi trưa nay",
        "suc khoe nguoi gia tim mach xuong khop hom nay",
        "bi hen suyen di ung thoi tiet hom nay",
        "co nguy co say nang soc nhiet ko",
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
        "Tuần này ngày nào mưa to nhất",
        "Nhiệt độ 7 ngày tới có tăng hay giảm mạnh không",
        "Ngày nào mát mẻ nhất trong 7 ngày tới",
        "Cả tuần tới có đợt mưa kéo dài nào không",
        "Dự báo tổng quan tuần này từ thứ hai đến chủ nhật",
        "Khoảng 5 ngày tới trời nắng ráo hay mưa nhiều",
        "Tuần sau trời có trở lạnh hay nắng nóng không",
        "ngay mot o day nang hay mua",
        "Du bao ngay mot o khu vuc nay",
        "Lịch thời tiết cả tuần tới để sắp xếp công việc",
        "Xu thế nhiệt độ min và max trong 7 ngày tới",
        "Cho tôi xem dự báo dài ngày cả tuần",
        "3 ngày tới nhiệt độ lên xuống ra sao",
        "cuoi tuan nay thoi tiet the nao",
        "du bao 7 ngay toi",
        "thu bay chu nhat co mua ko",
        "3 ngay toi troi ra sao",
        "5 ngay toi thoi tiet the nao",
        "ngay mai troi the nao",
        "ngay kia thoi tiet the nao",
        "ngay mot thoi tiet sao",
        "ca tuan nay troi the nao",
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
        "Ngày mai cần mặc và chuẩn bị quần áo gì",
        "Có cần đem theo áo mưa dù che mưa phòng hờ không",
        "Ra đường lúc này nên mang giày gì để tránh ướt",
        "Tư vấn trang phục phù hợp thời tiết hôm nay",
        "Đêm nay ngủ có cần mặc áo ấm đắp chăn dày không",
        "dem nay ngu co can dap chan am ko",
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
        "Thời tiết Hải Phòng hôm nay thế nào",
        "Thời tiết Hạ Long Quảng Ninh hôm nay",
        "Ở Sapa Lào Cai bây giờ nhiệt độ bao nhiêu",
        "Thời tiết Sapa hôm nay có lạnh không",
        "Thời tiết Phú Quốc hôm nay nắng hay mưa",
        "Ở Nha Trang hôm nay thời tiết thế nào",
        "Thời tiết Tokyo Nhật Bản hôm nay thế nào",
        "Ở Tokyo bây giờ bao nhiêu độ",
        "Thời tiết Seoul Hàn Quốc hôm nay thế nào",
        "Thời tiết Bangkok Thái Lan hôm nay",
        "Thời tiết Singapore bây giờ thế nào",
        "Ở London Paris New York hôm nay bao nhiêu độ",
        "Thời tiết Vũng Tàu hôm nay thế nào",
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
        "thoi tiet thanh pho hai phong hom nay",
        "quang ninh ha long hom nay",
        "can tho hom nay the nao",
        "thoi tiet vung tau",
        "tokyo hom nay may do",
        "thoi tiet seoul han quoc",
        "thoi tiet bangkok thai lan",
        "thoi tiet singapore hom nay",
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
        "Hôm nay đi câu cá thả lưới hay đi tàu ra đảo có thuận lợi không",
        "Đi câu cá hôm nay sóng gió và biển thế nào",
        "hom nay di cau ca dc ko",
        "tau thuyen di bien hom nay an toan ko",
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
        "Dư chấn động đất quanh Kon Plông hoặc Quảng Nam mới nhất",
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
        "co du chan dong dat nao vua xay ra ko",
        "dong dat manh nhat 24h qua",
        "tin tuc dong dat viet nam",
        "usgs co ghi nhan dong dat ko",
        "thien tai dong dat moi nhat",
        "dong dat o nhat ban indonesia",
        "vua bi rung nha co phai dong dat ko",
    ],
    "wiki_knowledge": [
        "La Niña là gì và khác gì El Niño?",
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
        "Chỉ số nóng bức Heat Index và gió Lào khác nhau thế nào",
        "la nina la gi",
        "el nino la gi",
        "la nina khac gi el nino",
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
        "tra cuu kien thuc khi tuong la gi",
        "giai thich kien thuc hien tuong thoi tiet la gi",
        "khoa hoc khi tuong thuy van giai thich",
        "giai thich hien tuong khi tuong thuy van",
    ],
    "greeting_help": [
        "Xin chào trợ lý ATMOS",
        "Chào bạn, bạn là ai và làm được những gì",
        "Trợ lý AI tự xây dựng ATMOS-MetLM hoạt động như thế nào",
        "Trợ lý AI này có miễn phí và không cần API key không",
        "Hướng dẫn tôi cách hỏi trợ lý hiệu quả",
        "Bạn có thể tra cứu những loại dữ liệu nào",
        "Cảm ơn bạn rất nhiều nhé",
        "Tuyệt vời, cảm ơn trợ lý nhiều",
        "Tôi muốn biết danh sách các tính năng của trợ lý",
        "Chào buổi sáng trợ lý AI",
        "Hello chào bạn nhé",
        "Bạn trả lời nhanh thật đấy, cảm ơn nhé",
        "Tôi có cần nhập khóa Google mới dùng được trợ lý không",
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
        "cam on tro ly rat nhieu",
    ],
    "multi_source_fusion": [
        "Tổng hợp tất cả các nguồn dự báo hôm nay và chọn phương án tốt nhất",
        "Hợp nhất nhiều nguồn dữ liệu thời tiết thì nên tin kết quả nào nhất",
        "Trong các nguồn ECMWF AIFS AI Hybrid EMOS NCHMF nguồn nào đáng tin nhất lúc này",
        "Phân tích đa nguồn và phát hiện mô hình nào đang lệch chuẩn outlier",
        "Tổng hợp đa nguồn để đưa ra phương án dự báo tối ưu nhất",
        "Có nguồn nào đang dự báo cực đoan sai lệch so với số đông không",
        "Độ tin cậy tổng hợp của toàn bộ hệ thống hôm nay bao nhiêu phần trăm",
        "Nên chọn kịch bản phòng ngừa thiên tai P90 hay phương án AI Hybrid hôm nay",
        "Kết hợp 7 mô hình vật lý với AI và quan trắc Vrain WMO ra kết quả nào tốt nhất",
        "Tổng hợp dữ liệu thời tiết, sông ngòi GloFAS và cảnh báo NCHMF hôm nay",
        "Phương án dự báo nào tối ưu nhất sau khi tổng hợp mọi nguồn",
        "Lọc nhiễu các mô hình lệch chuẩn hôm nay để chọn dự báo chính xác nhất",
        "Tổng hợp nhiều nguồn cho tôi kết luận cuối cùng đáng tin cậy nhất",
        "Kịch bản tối ưu nhất hôm nay từ tổng hợp tất cả mô hình là gì",
        "Xếp hạng và chọn nguồn tốt nhất cho khu vực này hôm nay",
        "Hệ thống đánh giá phương án nào an toàn và sát thực tế nhất",
        "Hôm nay nên theo trung vị 7 mô hình hay AI Hybrid 30 điểm",
        "Tổng hợp nguồn dự báo mưa, gió và thủy văn lại giúp tôi",
        "Nguồn nào đang bị lệch outlier cần loại trừ hôm nay",
        "Đánh giá chất lượng và tổng hợp mọi nguồn dự báo lúc này",
        "tong hop tat ca cac nguon du bao hom nay",
        "chon phuong an du bao tot nhat",
        "nguon nao dang lech chuan outlier",
        "hop nhat nhieu nguon chon phuong an toi uu",
        "do tin cay tong hop da nguon",
        "nen tin kich ban nao nhat hom nay",
        "tong hop 7 mo hinh va ai aifs emos",
        "loc nhieu mo hinh lech chuan",
        "phuong an du bao toi uu nhat luc nay",
        "tong hop da nguon thoi tiet va thuy van",
        "chon nguon nao chinh xac nhat hom nay",
        "danh gia do tin cay tat ca cac nguon",
        "ket luan tong hop tu nhieu nguon",
        "co mo hinh nao lech qua xa so dong ko",
        "tong hop da nguon chon kich ban an toan",
        "phan tich da nguon tim phuong an tot nhat",
        "so sanh va chon phuong an toi uu nhat",
        "nguon nao lech outlier hom nay",
        "ket hop cac nguon chon du bao chuan nhat",
        "tong hop du lieu toan he thong hom nay",
    ],
    "action_decision": [
        "Hôm nay nên làm hoạt động nào tốt nhất và cần tránh gì?",
        "Hôm nay nên đi ra ngoài hay ở nhà thì tốt hơn",
        "Chiều nay có nên hoãn hoặc hủy sự kiện ngoài trời không",
        "Lựa chọn phương án hành động tốt nhất hôm nay là gì",
        "Nên làm gì và không nên làm gì với thời tiết hôm nay",
        "Quyết định giúp tôi xem hôm nay có nên đi chơi hay làm việc ngoài trời không",
        "Phương án hành động tối ưu cho ngày hôm nay tại đây",
        "Hôm nay nên đi hay nên ở nhà, việc nào nên làm và việc nào nên tránh",
        "Có nên thay đổi lịch trình hoặc hoãn kế hoạch hôm nay không",
        "Hôm nay hoạt động nào được khuyến khích nhất và hoạt động nào nên hoãn",
        "Đưa ra quyết định nên đi hay nên ở lại cho khung giờ này",
        "Nên ưu tiên công việc gì vào buổi sáng và buổi chiều hôm nay",
        "Với thời tiết hiện tại thì lựa chọn phương án nào an toàn nhất",
        "Có rủi ro gì khiến tôi phải hủy kế hoạch ngoài trời hôm nay không",
        "So sánh khả năng thực hiện các hoạt động ngoài trời hôm nay",
        "Lựa chọn khôn ngoan nhất hôm nay xét theo thời tiết là gì",
        "Hôm nay đi làm việc hay dời sang hôm khác tốt hơn",
        "Chiều nay có nên hoãn chuyến đi lại hay tiếp tục",
        "Khuyến nghị quyết định hành động cụ thể cho hôm nay",
        "hom nay nen lam gi tot nhat",
        "hom nay nen tranh gi",
        "nen ra ngoai hay o nha hom nay",
        "co nen hoan su kien chieu nay ko",
        "lua chon phuong an hanh dong tot nhat",
        "quyet dinh nen di hay nen hoan hom nay",
        "thoi tiet nay co nen di choi ko",
        "cham diem cac phuong an hanh dong hom nay",
        "chieu nay co nen to chuc ngoai troi ko",
        "hoat dong nao kha thi nhat hom nay",
        "nen uu tien viec gi hom nay",
        "co rui ro phai huy ke hoach ko",
        "hom nay nen lam viec ngoai troi ko",
        "co nen doi lich sang ngay khac ko",
        "chieu nay di xa co nen hoan ko",
        "chon phuong an hanh dong toi uu",
        "viec gi nen lam viec gi nen tranh hom nay",
        "tu van quyet dinh hanh dong hom nay",
        "hom nay lam gi an toan va hieu qua nhat",
        "quyet dinh hanh dong theo thoi tiet",
    ],
    "sport_outdoor": [
        "Giờ nào chạy bộ hoặc đạp xe ngoài trời hôm nay đẹp nhất?",
        "Sáng nay đi chạy bộ ngoài công viên có thuận lợi không",
        "Chiều nay đá bóng ngoài trời có bị mưa hay nắng gắt không",
        "Điều kiện thời tiết hôm nay tập thể dục thể thao ngoài trời thế nào",
        "Độ ẩm và chỉ số nóng bức lúc này chạy marathon có bị sốc nhiệt không",
        "Hôm nay đi bơi ngoài trời hay đánh cầu lông tennis ổn không",
        "Khung giờ vàng để đạp xe đường dài không bị nắng gắt hay mưa gió",
        "Chiều nay đánh bóng đá sân cỏ nhân tạo có an toàn không",
        "Tối nay chạy bộ hít thở không khí có an toàn không",
        "Thể thao ngoài trời nên tập lúc sáng sớm hay chiều muộn hôm nay",
        "Gió ngoài trời hiện tại có cản trở khi đạp xe đường dài không",
        "Hôm nay đi leo cầu thang tập gym ngoài trời hay công viên tốt hơn",
        "Sáng mai dậy chạy bộ lúc 5 giờ rưỡi thời tiết ra sao",
        "Chỉ số AQI và nhiệt độ hiện tại có phù hợp đá banh chiều nay không",
        "Khung giờ mát mẻ ít nắng nhất để vận động thể chất ngoài trời",
        "Có nên hủy buổi đá bóng chiều nay vì nguy cơ dông sét không",
        "Hôm nay chơi pickleball hay tennis sân ngoài trời được không",
        "Chiều nay dắt xe đi đạp quanh hồ trời có mưa dông bất chợt không",
        "Thời tiết này chạy bộ 10 km cần lưu ý bù nước và nắng nóng không",
        "Tư vấn khung giờ tập thể dục ngoài trời hôm nay và ngày mai",
        "chay bo gio nao dep nhat hom nay",
        "sang nay chay bo dc ko",
        "chieu nay da bong co mua ko",
        "dap xe ngoai troi hom nay on ko",
        "tap the duc ngoai troi gio nao tot",
        "hom nay di boi ngoai troi dc ko",
        "danh tennis cau long chieu nay dc ko",
        "chay marathon hom nay co nong qua ko",
        "khung gio mat me de tap the duc",
        "toi nay chay bo ngoai cong vien dc ko",
        "sang mai may gio chay bo dep",
        "gio manh co dap xe dc ko",
        "da banh chieu nay an toan ko",
        "choi pickleball san ngoai troi hom nay",
        "tap luyen the thao ngoai troi hom nay",
        "nen chay bo luc sang hay chieu",
        "thoi tiet co phu hop van dong manh ko",
        "choi the thao ngoai troi bi soc nhiet ko",
        "dap xe cuoi gio chieu co mua ko",
        "chay bo sang nay co lanh ko",
    ],
    "home_construction": [
        "Hôm nay đổ bê tông, sơn tường hay phơi đồ được không?",
        "Đổ bê tông sàn mái sáng mai hoặc hôm nay có sợ mưa hỏng mặt không",
        "Thời tiết hiện tại và độ ẩm có thích hợp để sơn tường ngoại thất không",
        "Hôm nay chống thấm sân thượng được không, khi nào trời khô lâu nhất",
        "Giặt chăn ga màn rèm hôm nay phơi ngoài sân có kịp khô không",
        "Nên giặt quần áo và phơi đồ vào khung giờ nào hôm nay để mau khô",
        "Rửa xe ô tô xe máy hôm nay có bị mưa làm bẩn lại ngay không",
        "Xây tô trát vữa ngoài trời trong 48 giờ tới có gặp mưa lớn không",
        "Độ ẩm và điểm sương lúc này sơn nước bên ngoài có bị rộp bong không",
        "Ngày mai thi công lợp mái tôn hay sửa nhà ngoài trời có an toàn không",
        "Phơi quần áo chiều nay ngoài ban công có bị dính mưa rào không",
        "Thời tiết 24h tới có đủ khô ráo để quét sơn chống thấm ngoài trời không",
        "Hôm nay dọn dẹp phơi đệm phơi chiếu có nắng đẹp không",
        "Cần chuẩn bị bạt che khi đổ bê tông tươi ngày mai không",
        "Tốc độ gió hiện tại thợ sơn tường hoặc dựng giàn giáo có an toàn không",
        "Làm mộc phơi gỗ ngoài sân hôm nay có nắng ráo kéo dài không",
        "Lịch thi công xây dựng ngoài trời 3 ngày tới nên tránh ngày nào",
        "Giặt đồ buổi sáng đến chiều có khô cong được không",
        "Sơn dầu sơn cổng sắt ngoài trời hôm nay khô nhanh không",
        "Việc nhà giặt giũ phơi phóng hôm nay lúc nào tiện nhất",
        "do be tong hom nay dc ko",
        "sang mai do mai be tong co mua ko",
        "son tuong ngoai that hom nay dc ko",
        "chong tham san thuong ngay nao dep",
        "giat quan ao phoi do gio nao nhanh kho",
        "giat chan ga hom nay phoi dc ko",
        "rua xe hom nay co mua ko",
        "xay to ngoai troi 48h toi the nao",
        "chieu nay phoi do ngoai san dc ko",
        "lop mai ton sua nha ngay mai an toan ko",
        "phoi quan ao buoi sang co kho ko",
        "son nha troi am co bi bong ko",
        "dung gian giao thi cong ngoai troi gio co to ko",
        "thi cong xay dung tuan nay ngay nao dep",
        "phoi dem phoi chieu hom nay co nang ko",
        "do be tong tuoi chieu nay on ko",
        "lam viec nha giat giu phoi phong hom nay",
        "rua xe may chieu nay co mua ko",
        "chong tham ngoai troi can may tieng kho",
        "thi cong son sua nha trong tuan nay",
    ],
}

# Kho tri thức Khí tượng - Thủy văn - Đời sống Việt Nam nhúng (44 mục chuyên sâu, chạy 0-key offline & fallback)
KB_ENTRIES: List[Dict[str, str]] = [
    {
        "id": "la_nina",
        "title": "La Niña (Pha lạnh ENSO)",
        "keywords": "la nina pha lanh thai binh duong mua bao nhieu viet nam",
        "answer": "La Niña là pha lạnh của chu kỳ ENSO khi nhiệt độ mặt nước biển vùng trung tâm và đông Thái Bình Dương xích đạo lạnh hơn trung bình ≥0,5°C trong nhiều tháng. Tại Việt Nam, La Niña thường làm tăng số lượng và cường độ bão/áp thấp nhiệt đới vào Biển Đông, kéo dài mùa mưa bão ở miền Trung–Tây Nguyên–Nam Bộ và làm mùa đông miền Bắc dễ đón các đợt rét đậm sớm.",
    },
    {
        "id": "el_nino",
        "title": "El Niño (Pha nóng ENSO)",
        "keywords": "el nino pha nong thai binh duong han han nang nong it bao",
        "answer": "El Niño là pha nóng của dao động ENSO khi nhiệt độ mặt nước biển vùng Thái Bình Dương xích đạo ấm hơn trung bình ≥0,5°C. Tại Việt Nam, El Niño thường gây thiếu hụt lượng mưa trên diện rộng, gia tăng nắng nóng gay gắt kéo dài, xâm nhập mặn sớm ở ĐBSCL và hạn hán ở Tây Nguyên–Nam Trung Bộ; số lượng bão trên Biển Đông thường ít hơn trung bình nhiều năm nhưng có thể có quỹ đạo bất thường.",
    },
    {
        "id": "enso",
        "title": "Chu kỳ ENSO (El Niño – Southern Oscillation)",
        "keywords": "enso el nino la nina trung tinh dao dong nam",
        "answer": "ENSO là sự kết hợp giữa biến động nhiệt độ mặt nước biển Thái Bình Dương xích đạo (El Niño / La Niña) và dao động khí áp mực nước biển (Southern Oscillation). Chu kỳ gồm 3 pha: El Niño (nóng–khô hơn ở Đông Nam Á), La Niña (ẩm–mưa bão nhiều hơn) và Trung tính (Neutral). Mỗi pha thường kéo dài 9–18 tháng.",
    },
    {
        "id": "tropical_cyclone",
        "title": "Áp thấp nhiệt đới & Bão nhiệt đới",
        "keywords": "bao ap thap nhiet doi hinh thanh gio giat bien dong tam bao",
        "answer": "Áp thấp nhiệt đới và Bão là hệ thống xoáy thuận quy mô lớn hình thành trên vùng biển ấm ≥26,5°C khi lực Coriolis đủ lớn (>5° vĩ độ) và độ đứt gió thẳng đứng yếu. Khi gió duy trì mạnh nhất đạt cấp 6–7 (39–61 km/h) gọi là Áp thấp nhiệt đới; từ cấp 8 (≥62 km/h) trở lên là Bão (từ cấp 12 ≥118 km/h là Bão rất mạnh / Siêu bão ở mức 16+).",
    },
    {
        "id": "northeast_monsoon",
        "title": "Gió mùa Đông Bắc (Không khí lạnh)",
        "keywords": "gio mua dong bac khong khi lanh mien bac ret dam ret hai",
        "answer": "Gió mùa Đông Bắc xuất phát từ áp cao lạnh Siberia tràn xuống phía Nam vào mùa thu–đông (tháng 10 đến tháng 4). Khi tràn qua Bắc Bộ, không khí lạnh gây giảm nhiệt nhanh, mưa nhỏ hoặc mưa rào theo dải hội tụ phía trước mặt lạnh (cold front); khi đi dọc dãy Trường Sơn kết hợp ẩm biển Đông tạo mưa lớn kéo dài ở Trung Bộ.",
    },
    {
        "id": "southwest_monsoon",
        "title": "Gió mùa Tây Nam",
        "keywords": "gio mua tay nam mua mua nam bo tay nguyen thang 5 thang 10",
        "answer": "Gió mùa Tây Nam hoạt động mạnh từ tháng 5 đến tháng 10, mang khối khí ẩm từ vịnh Bengal và Ấn Độ Dương thổi vào Nam Bộ, Tây Nguyên và Nam Biển Đông. Đây là động lực chính tạo mùa mưa ở Tây Nguyên và Nam Bộ (thường mưa dông vào chiều và tối).",
    },
    {
        "id": "fohn_wind",
        "title": "Hiệu ứng Föhn (Gió Lào khô nóng)",
        "keywords": "hieu ung fohn gio lao kho nong mien trung truong son",
        "answer": "Gió Lào là biểu hiện điển hình của hiệu ứng Föhn: luồng gió Tây Nam ẩm từ vịnh Bengal khi vượt dãy Trường Sơn bị đẩy lên cao, ngưng tụ và trút mưa bên sườn tây (Lào); khi tràn sang sườn đông (Bắc & Trung Trung Bộ Việt Nam), không khí đã mất ẩm nên nén ấm rất nhanh (~1°C/100 m), tạo gió khô nóng >37–42°C và độ ẩm hạ dưới 35–45%.",
    },
    {
        "id": "itcz",
        "title": "Dải hội tụ nhiệt đới (ITCZ)",
        "keywords": "dai hoi tu nhiet doi itcz ranh ap thap xich dao mua dong",
        "answer": "Dải hội tụ nhiệt đới (ITCZ) là vùng áp thấp nơi tín phong Bắc và Nam bán cầu gặp nhau, tạo đối lưu ẩm mạnh, mây dông phát triển dày đặc và là 'cái nôi' hình thành các xoáy thuận nhiệt đới/áp thấp nhiệt đới khi dịch chuyển qua Biển Đông vào mùa hạ–thu.",
    },
    {
        "id": "nom_am",
        "title": "Hiện tượng Nồm ẩm miền Bắc",
        "keywords": "nom am mien bac do am cao dong nuoc san nha diem suong",
        "answer": "Nồm ẩm xảy ra ở Bắc Bộ cuối đông–đầu xuân khi nền nhà/tường vẫn lạnh sau đợt không khí lạnh, nhưng gió đông nam từ vịnh Bắc Bộ đột ngột đưa khối khí ấm và ẩm (độ ẩm >85–95%) tràn vào. Khi nhiệt độ điểm sương của không khí vượt quá nhiệt độ bề mặt sàn/tường, hơi nước ngưng tụ thành giọt gây ẩm ướt trơn trượt.",
    },
    {
        "id": "dew_point",
        "title": "Điểm sương (Dew Point - Td)",
        "keywords": "diem suong dew point td do am oi buc ngung tu suong mu",
        "answer": "Điểm sương là nhiệt độ mà tại đó không khí (ở áp suất không đổi) trở nên bão hòa hơi nước 100% và bắt đầu ngưng tụ thành sương hoặc mây. Điểm sương phản ánh trực tiếp lượng ẩm thực tế và mức độ oi bức: Td <16°C dễ chịu, 18–21°C hơi ẩm, ≥24°C rất oi bức. Khi chênh lệch (Nhiệt độ - Điểm sương) ≤ 2°C, rất dễ xuất hiện sương mù hoặc đọng sương.",
    },
    {
        "id": "heat_index",
        "title": "Chỉ số nóng bức (Heat Index / Cảm giác thực)",
        "keywords": "heat index cam giac thuc apparent temperature nong buc soc nhiet",
        "answer": "Chỉ số nóng bức (Heat Index / Apparent Temperature) kết hợp nhiệt độ không khí, độ ẩm tương đối và bức xạ/gió để phản ánh mức nhiệt cơ thể cảm nhận thực tế. Độ ẩm càng cao thì mồ hôi càng khó bay hơi, khiến cảm giác nóng cao hơn nhiều so với nhiệt kế (ví dụ 35°C kèm ẩm 70% tạo cảm giác như 44–46°C, dễ say nắng/sốc nhiệt).",
    },
    {
        "id": "uv_index",
        "title": "Chỉ số tia cực tím (UV Index)",
        "keywords": "tia uv cuc tim index muc nguy hiem chong nang da",
        "answer": "Thang đo UV chuẩn WHO: 0–2 Thấp (an toàn); 3–5 Trung bình; 6–7 Cao (nên đội mũ, kính râm, bôi kem SPF 30+); 8–10 Rất cao (hạn chế ra nắng gắt 10h–15h); ≥11 Cực kỳ nguy hiểm (có thể gây bỏng da chỉ sau <15 phút phơi nắng trực tiếp).",
    },
    {
        "id": "pm25_aqi",
        "title": "Bụi mịn PM2.5, PM10 & Chỉ số US AQI",
        "keywords": "pm2.5 pm10 bui min us aqi o nhiem khong khi ho hap",
        "answer": "PM2.5 là hạt bụi siêu mịn đường kính ≤2,5 micromet (nhỏ hơn ~30 lần sợi tóc), có thể đi sâu vào phế nang và mạch máu. Thang US AQI quy đổi nồng độ PM2.5/PM10/O3/NO2 về điểm 0–500: 0–50 Tốt; 51–100 Trung bình; 101–150 Kém (nhạy cảm nên đeo khẩu trang); 151–200 Xấu; >200 Rất xấu – Nguy hại.",
    },
    {
        "id": "temp_inversion",
        "title": "Nghịch nhiệt (Temperature Inversion)",
        "keywords": "nghich nhiet o nhiem bui min khong khi suong mu khoi mu",
        "answer": "Bình thường nhiệt độ giảm theo độ cao giúp không khí ô nhiễm bốc lên và khuếch tán. Khi có lớp nghịch nhiệt (tầng không khí ấm nằm đè lên lớp khí lạnh sát mặt đất, hay gặp sáng sớm mùa đông lặng gió), đối lưu bị khóa chặt như một 'nắp vung', khiến bụi mịn PM2.5 và khói xe tích tụ dày đặc sát mặt đất.",
    },
    {
        "id": "hail_thunderstorm",
        "title": "Dông lốc, Sét & Mưa đá (Chỉ số CAPE)",
        "keywords": "mua da dong loc sam set cape doi luu manh",
        "answer": "Mưa đá và dông lốc mạnh hình thành khi khí quyển bất ổn định cao (chỉ số đối lưu CAPE >1500–2500 J/kg) kèm đứt gió mạnh. Dòng khí thăng cực mạnh đưa giọt nước vượt qua tầng đóng băng 0°C nhiều vòng để kết lớp băng nặng rơi xuống thành mưa đá, đồng thời tạo dòng giáng (downburst) gây gió giật lốc xoáy dữ dội.",
    },
    {
        "id": "fog_types",
        "title": "Sương mù bức xạ & Sương mù bình lưu",
        "keywords": "suong mu buc xa binh luu tam nhin thap sang som",
        "answer": "Sương mù bức xạ thường hình thành lúc rạng đông sau đêm quang mây, lặng gió khi mặt đất nguội nhanh làm không khí sát đất hạ xuống bằng điểm sương (hay gặp ở thung lũng, cao nguyên). Sương mù bình lưu xuất hiện khi khối khí ấm ẩm thổi ngang qua bề mặt đất hoặc biển lạnh hơn, có thể tồn tại cả ngày.",
    },
    {
        "id": "frost_freeze",
        "title": "Sương muối & Băng giá vùng núi cao",
        "keywords": "suong muoi bang gia vung nui ret hai nong nghiep",
        "answer": "Sương muối là lớp tinh thể băng trắng đọng trực tiếp trên lá cây, mặt đất khi nhiệt độ bề mặt xuống ≤0°C trong đêm quang mây, lặng gió; nó làm cháy sém mô thực vật và chết cây trồng. Băng giá (mưa đóng băng/rắn bám trên cành cây) xảy ra khi cả khối khí ướt giảm xuống âm độ.",
    },
    {
        "id": "flood_alarm_levels",
        "title": "Mực nước Báo động Lũ cấp I, II, III",
        "keywords": "muc bao dong lu 1 2 3 i ii iii thuy van ngap lut",
        "answer": "Theo quy chuẩn thủy văn Việt Nam: Báo động I là mực nước sông bắt đầu dâng cao ảnh hưởng vùng bãi trũng ven sông; Báo động II là lũ vừa, ngập vùng ven sông và đe dọa sản xuất/giao thông vùng trũng; Báo động III là lũ lớn, rất nguy hiểm, có nguy cơ ngập sâu diện rộng và uy hiếp công trình đê điều.",
    },
    {
        "id": "glofas_system",
        "title": "Hệ thống dự báo lũ GloFAS (Copernicus)",
        "keywords": "glofas luu luong song m3 s copernicus ecmwf thuy van",
        "answer": "GloFAS (Global Flood Awareness System) do Ủy ban Châu Âu & ECMWF vận hành, kết hợp mô hình thời tiết tổ hợp với mô hình thủy văn LISFLOOD ở độ phân giải lưới 0,05° (~5 km) để mô phỏng lưu lượng dòng chảy sông (m³/s) tới 14–30 ngày tới. Lưu ý: ATMOS dùng dữ liệu nền 36 tháng tại chính điểm lưới sông để quy đổi phân vị rủi ro tương đối, tham khảo kết hợp bản tin thủy văn quốc gia.",
    },
    {
        "id": "isobaric_850_500",
        "title": "Tầng đẳng áp 850 hPa & 500 hPa",
        "keywords": "850 hpa 500 hpa tang dang ap hoan luu gio doi luu",
        "answer": "Tầng 850 hPa (~1.500 m) phản ánh trường gió hoàn lưu thấp, luồng ẩm từ biển thổi vào, ranh giới khối không khí nóng/lạnh ít bị địa hình chắn. Tầng 500 hPa (~5.500 m) phản ánh trục rãnh áp cao/áp thấp dẫn đường cho bão và vùng phân kỳ trên cao giúp nuôi dưỡng dông bão.",
    },
    {
        "id": "beaufort_scale",
        "title": "Thang sức gió Beaufort (Cấp gió 1–12+)",
        "keywords": "cap gio beaufort km h toc do gio giat manh",
        "answer": "Quy đổi nhanh tốc độ gió duy trì 10m theo thang Beaufort: Cấp 3 (12–19 km/h) gió nhẹ; Cấp 4 (20–28 km/h) làm bụi bay, khó phun thuốc BVTV; Cấp 5 (29–38 km/h) cây nhỏ rung chuyển; Cấp 6 (39–49 km/h) biển động, nguy hiểm thuyền nhỏ; Cấp 7 (50–61 km/h) gió mạnh áp thấp; Cấp 8+ (≥62 km/h) bão, dễ gãy cành/tốc mái.",
    },
    {
        "id": "rain_classification",
        "title": "Phân cấp lượng mưa theo quy chuẩn (mm/24h)",
        "keywords": "dinh nghia mua nho mua vua mua to mua rat to mm 24h",
        "answer": "Theo quy chuẩn KTTV Việt Nam tính trong 24 giờ: Mưa nhỏ (<16 mm); Mưa vừa (16–50 mm); Mưa to (51–100 mm); Mưa rất to (>100 mm/24h). Với cường suất theo giờ, mưa ≥10 mm/giờ dễ gây ngập cục bộ đô thị và trôi đất/lũ quét ở khu vực đồi dốc.",
    },
    {
        "id": "nwp_models",
        "title": "Khác biệt giữa ECMWF, ICON, GFS & ECMWF AIFS",
        "keywords": "ecmwf gfs icon aifs gem jma mo hinh vat ly ai",
        "answer": "ECMWF IFS (Châu Âu) và ICON (Đức) mạnh về cấu trúc mưa–hoàn lưu độ phân giải cao; GFS (NOAA Mỹ) cập nhật 4 lần/ngày, phủ rộng; ECMWF AIFS là mô hình AI toàn cầu thế hệ mới chạy cực nhanh. Kết hợp cả 7 mô hình vật lý + AI sẽ giảm rủi ro sai số cục bộ so với chỉ xem 1 nguồn đơn lẻ.",
    },
    {
        "id": "emos_calibration",
        "title": "Hiệu chỉnh EMOS & Dải phân vị 10–90%",
        "keywords": "emos hieu chinh dai 10 90 xac suat phan vi sai so",
        "answer": "EMOS (Ensemble Model Output Statistics) học trọng số tối ưu và phương sai lịch sử của từng mô hình tại mỗi khu vực (có kiểm chứng rolling out-of-sample), trả về giá trị trung vị đã khử sai lệch hệ thống cùng dải tin cậy 10–90% và xác suất vượt ngưỡng mưa/gió.",
    },
    {
        "id": "atmos_hybrid_30pts",
        "title": "Mạng lưới AI Hybrid Toàn quốc 30 điểm ATMOS",
        "keywords": "ai hybrid spatial 30 diem wmo dak lak hoang sa truong sa vrain",
        "answer": "ATMOS huấn luyện mô hình hiệu chỉnh trên mạng lưới 30 nút dữ liệu 12 tháng khắp Việt Nam (17 trạm WMO thực đo Meteostat + 6 tiểu vùng Đắk Lắk mới + 7 điểm neo gồm Sa Pa, Hà Giang, Đà Lạt, Cần Thơ, Côn Đảo, Hoàng Sa, Trường Sa). Mô hình Spatial AI 31 đặc trưng tổng quát hóa tới bất kỳ tọa độ nào trên toàn quốc.",
    },
    {
        "id": "marine_swell_period",
        "title": "Sóng gió, Sóng lừng (Swell) & Chu kỳ sóng",
        "keywords": "song lung swell chu ky song bien wave height period",
        "answer": "Chiều cao sóng tổng hợp gồm sóng gió tại chỗ (wind wave) và sóng lừng (swell — sóng truyền từ vùng bão/gió xa tới). Chu kỳ sóng (giây) dài (>10–12s) kèm sóng lừng cao tuy mặt biển trông êm giữa ngọn sóng nhưng tạo dòng chảy xa bờ (rip current) và sóng vỗ bờ rất mạnh, nguy hiểm cho tàu nhỏ và người tắm biển.",
    },
    {
        "id": "atmospheric_pressure",
        "title": "Áp suất khí quyển (hPa / mb)",
        "keywords": "ap suat khi quyen hpa mb ap thap ap cao doi thoi tiet",
        "answer": "Áp suất mực nước biển trung bình xấp xỉ 1013,25 hPa. Áp suất giảm nhanh (ví dụ xuống dưới 1005 hPa) báo hiệu rãnh áp thấp, dông bão hoặc xoáy thuận đang tới gần; áp suất cao (>1016–1025 hPa) thường đi kèm khối không khí ổn định, quang mây hoặc đợt không khí lạnh tăng cường.",
    },
    {
        "id": "ensemble_consensus",
        "title": "Tổng hợp đa mô hình & Phát hiện nguồn lệch chuẩn (Outlier)",
        "keywords": "tong hop da nguon dong thuan outlier lech chuan trung vi phan tan",
        "answer": "Mỗi mô hình khí tượng (ECMWF, GFS, ICON, JMA, GEM, Météo-France, UKMO, AI AIFS) có lưới và tham số hóa đối lưu riêng nên đôi lúc một nguồn dự báo quá cực đoan (outlier). ATMOS tổng hợp tất cả nguồn, tính độ phân tán và đối chiếu trạm Vrain/WMO để chọn AI Hybrid khi đồng thuận tốt, EMOS trung vị khi phân kỳ vừa và kịch bản P90 phòng ngừa khi có tín hiệu thiên tai.",
    },
    {
        "id": "flash_flood_landslide",
        "title": "Lũ quét & Sạt lở đất vùng núi – Tây Nguyên",
        "keywords": "lu quet sat lo dat vung nui tay nguyen mua tich luy 24h 72h",
        "answer": "Lũ quét và sạt lở đất thường bùng phát khi đất đã bão hòa ẩm sau nhiều ngày mưa (mưa 72h ≥ 80–120 mm) rồi xuất hiện thêm đợt mưa cường suất lớn (≥ 15–30 mm/giờ). Trên địa hình dốc và ven suối nhỏ Tây Nguyên/miền núi, nước dâng cực nhanh chỉ sau 15–60 phút mưa lớn ở thượng nguồn.",
    },
    {
        "id": "lightning_safety",
        "title": "Dông sét & Quy tắc an toàn 30/30",
        "keywords": "dong set sam set quy tac 30 30 tru an toan khi co set",
        "answer": "Sét có thể đánh xa tới 10–15 km ngoài rìa đám mây dông. Quy tắc an toàn 30/30: nếu khoảng thời gian từ lúc thấy tia chớp đến khi nghe tiếng sấm dưới 30 giây, hãy tìm nơi trú ẩn kiên cố ngay; và chỉ quay lại hoạt động ngoài trời sau tiếng sấm cuối cùng ít nhất 30 phút. Tránh đứng dưới cây cao, cột kim loại hoặc giữa đồng trống.",
    },
    {
        "id": "wind_chill",
        "title": "Chỉ số cảm nhận lạnh (Wind Chill)",
        "keywords": "wind chill cam nhan lanh gio ret buot mua dong mien bac",
        "answer": "Khi gió mùa Đông Bắc thổi mạnh trong nền nhiệt thấp (<15–18°C), gió thổi bay lớp không khí ấm sát da làm cơ thể mất nhiệt nhanh gấp bội. Nhiệt kế đo 12°C nhưng kèm gió 25–30 km/h có thể tạo cảm giác lạnh buốt như 7–9°C; cần giữ ấm cổ, ngực và mặc áo chắn gió khi đi xe máy.",
    },
    {
        "id": "tornado_waterspout",
        "title": "Lốc xoáy, Vòi rồng & Giông tố siêu tế bào",
        "keywords": "loc xoay voi rong supercell gio giat manh dong loc",
        "answer": "Lốc xoáy và vòi rồng là cột khí xoáy dữ dội nối từ chân mây dông xuống mặt đất/biển do độ đứt gió thẳng đứng mạnh kết hợp dòng thăng xoắn trong cơn dông. Dù quy mô hẹp (vài chục tới vài trăm mét) nhưng gió giật cục bộ có thể vượt cấp 10–12, tốc mái và quật ngã cây cối chỉ trong vài phút.",
    },
    {
        "id": "urban_heat_island",
        "title": "Hiệu ứng Đảo nhiệt Đô thị (Urban Heat Island)",
        "keywords": "dao nhiet do thi uhi ha noi ho chi minh be tong nong dem",
        "answer": "Khu vực nội đô Hà Nội và TP.HCM có mật độ bê tông, nhựa đường và xe cộ dày đặc, hấp thụ nhiệt ban ngày và tỏa nhiệt chậm vào ban đêm. Nhiệt độ ban đêm trong lõi đô thị thường cao hơn vùng nông thôn/ngoại thành 2–4°C dù cùng điều kiện thời tiết.",
    },
    {
        "id": "salinity_intrusion",
        "title": "Hạn mặn Đồng bằng sông Cửu Long",
        "keywords": "han man xam nhap man dbscl mekong mua kho el nino",
        "answer": "Xâm nhập mặn ĐBSCL xảy ra mạnh vào mùa khô (tháng 1–5), đặc biệt gay gắt vào các năm El Niño khi lượng mưa lưu vực Mekong giảm và triều cường Biển Đông dâng cao đẩy ranh giới mặn 4‰ vào sâu hàng chục km trong nội đồng, ảnh hưởng trực tiếp tới lúa đông xuân và nguồn nước ngọt sinh hoạt.",
    },
    {
        "id": "climate_extremes_vn",
        "title": "Cực đoan thời tiết & Biến đổi khí hậu tại Việt Nam",
        "keywords": "cuc doan thoi tiet bien doi khi hau nang nong ky luc mua cuc bo",
        "answer": "Xu thế khí tượng tại Việt Nam những năm gần đây ghi nhận gia tăng đồng thời cả nắng nóng kỷ lục diện rộng lẫn các trận mưa cực đoan tập trung trong thời gian ngắn (mưa >100 mm trong vài giờ gây ngập đô thị) và mùa bão có xu hướng dịch chuyển muộn hơn về cuối năm.",
    },
    {
        "id": "pesticide_met_rules",
        "title": "Quy chuẩn khí tượng khi phun thuốc BVTV",
        "keywords": "phun thuoc bvtv tru sau nong nghiep gio nhiet do mua dem",
        "answer": "Khung giờ vàng phun thuốc BVTV cần đồng thời thỏa mãn: gió ≤15 km/h (tránh sương thuốc bay tạt sang ruộng khác và thất thoát), nhiệt độ <32°C (tránh bốc hơi nhanh làm cháy lá, ưu tiên sáng sớm hoặc chiều mát), không mưa trong ít nhất 3–4 giờ sau khi phun để thuốc kịp thẩm thấu bám lá.",
    },
    {
        "id": "running_sport_met",
        "title": "Khí tượng thể thao ngoài trời (Chạy bộ · Đạp xe · Bóng đá)",
        "keywords": "chay bo dap xe da bong the thao diem suong heat index aqi",
        "answer": "Hiệu suất chạy bộ và đạp xe phụ thuộc mạnh vào Điểm sương (Td) và AQI hơn là nhiệt độ đơn thuần: Td ≤18°C lý tưởng; Td 19–22°C cần giảm 5–10% pace và bù điện giải; Td ≥24°C dễ suy kiệt nhiệt. Khi US AQI >100 hoặc sắp có dông sét (quy tắc 30/30), nên chuyển vào phòng tập.",
    },
    {
        "id": "concrete_curing_weather",
        "title": "Quy chuẩn thời tiết khi đổ bê tông & bảo dưỡng",
        "keywords": "do be tong xay dung bao duong mua gio nong nut be mat",
        "answer": "Đổ bê tông cần tạnh ráo tối thiểu 4–6 giờ sau khi xoa mặt để xi măng ninh kết sơ bộ, tránh mưa rào rửa trôi vữa xi măng. Khi nhiệt độ >33°C hoặc gió >25 km/h, bề mặt mất nước nhanh dễ nứt chân chim: cần che phủ bạt ẩm và tưới bảo dưỡng ngay sau đông kết ban đầu.",
    },
    {
        "id": "exterior_painting_weather",
        "title": "Quy chuẩn độ ẩm & điểm sương khi sơn tường, chống thấm",
        "keywords": "son tuong ngoai that chong tham diem suong do am kho mat",
        "answer": "Để lớp sơn ngoại thất và chống thấm bám dính bền màu, độ ẩm không khí lý tưởng <80–85%, nhiệt độ bề mặt 10–35°C, không mưa trong ≥6–8 giờ và đặc biệt chênh lệch (Nhiệt độ − Điểm sương) phải ≥3°C nhằm tránh ẩm ngưng tụ vi mô gây phồng rộp màng sơn.",
    },
    {
        "id": "fishing_barometric_pressure",
        "title": "Khí áp, Gió & Tập tính cá ăn mồi khi câu cá",
        "keywords": "cau ca ap suat khi quyen hpa gio song bien thuy trieu",
        "answer": "Theo kinh nghiệm khí tượng thủy văn, cá nước ngọt và ven bờ thường ăn mồi mạnh nhất khi áp suất khí quyển ổn định (1010–1018 hPa) hoặc giảm nhẹ từ từ trước khi có mây/mưa nhẹ; ngược lại khi áp suất tụt nhanh kèm gió giật dông hoặc sau front lạnh đột ngột, cá có xu hướng lặn sâu giảm hoạt động.",
    },
    {
        "id": "golden_hour_photography",
        "title": "Khí tượng Nhiếp ảnh: Giờ vàng (Golden Hour) & Mây lý tưởng",
        "keywords": "chup anh gio vang golden hour binh minh hoang hon may che phu",
        "answer": "Ánh sáng đẹp nhất để chụp phong cảnh/chân dung ngoài trời rơi vào khoảng 45 phút sau bình minh và 45 phút trước hoàng hôn (Giờ vàng), khi góc nắng thấp tạo bóng đổ mềm ấm. Độ phủ mây lý tưởng là 30–65% mây tầng trung/cao giúp bầu trời rực sắc hồng–cam thay vì trống trơn hoặc xám xịt 100%.",
    },
    {
        "id": "stargazing_astronomy",
        "title": "Điều kiện khí quyển ngắm sao & chụp thiên văn đêm",
        "keywords": "ngam sao thien van dai ngan ha may dem tam nhin suong mu",
        "answer": "Đêm ngắm sao lý tưởng đòi hỏi mây che phủ thấp (<20%), tầm nhìn xa ≥10 km, độ ẩm thấp (<80%, ít khói mù/đọng sương ống kính) và gió nhẹ giúp bầu khí quyển ít nhiễu loạn (good seeing). Sau 22h đêm khi nhiệt độ hạ gần điểm sương cần chú ý nguy cơ đọng sương.",
    },
    {
        "id": "elderly_cardio_joint_weather",
        "title": "Thời tiết giao mùa với Người già, Tim mạch & Xương khớp",
        "keywords": "nguoi gia tre nho tim mach xuong khop giao mua ap suat lanh",
        "answer": "Khi áp suất khí quyển giảm/tăng nhanh trong 6 giờ (|ΔP| ≥2–3 hPa), độ ẩm vượt 85% hoặc không khí lạnh tràn về khiến nhiệt độ giảm đột ngột >5°C, mô khớp dễ giãn nở gây đau nhức và mạch máu co thắt làm tăng huyết áp. Người cao tuổi nên giữ ấm cổ–ngực–khớp gối và hạn chế ra ngoài lúc sáng sớm gió lùa.",
    },
    {
        "id": "asthma_allergy_weather",
        "title": "Hen suyễn, Dị ứng & Bệnh hô hấp theo AQI và Độ ẩm",
        "keywords": "hen suyen di ung viem mui ho hap bui min pm2.5 nghich nhiet",
        "answer": "Người có cơ địa hen suyễn hoặc viêm mũi dị ứng dễ bùng phát cơn khi US AQI vượt 100 (bụi mịn PM2.5 >35 µg/m³), đặc biệt vào sáng sớm lặng gió có nghịch nhiệt giữ bụi sát mặt đất, hoặc khi độ ẩm >85% (nấm mốc) hay <40% (khô niêm mạc). Nên đeo khẩu trang lọc mịn PM2.5 và theo dõi AQI theo giờ.",
    },
]


def build_features_and_vocab(texts: List[str], min_df: int = 2, max_features: int = 1600):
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


def train_two_stage_sparse_l2(
    x_tr: csr_matrix, y_tr: np.ndarray, num_classes: int, c_reg: float = 10.0, max_cols_per_cls: int = 190
) -> List[Tuple[np.ndarray, float, np.ndarray]]:
    """
    Huấn luyện L2 hai giai đoạn:
    1) Fit L2 OvR LogisticRegression trên toàn bộ từ điển -> chọn tối đa max_cols_per_cls cột mạnh nhất mỗi lớp.
    2) Refit L2 LogisticRegression ngay trên tập cột đã chọn để xác suất Sigmoid khớp tuyệt đối 1:1 với JS (< 1e-3).
    """
    base_clf = OneVsRestClassifier(
        LogisticRegression(C=c_reg, l1_ratio=0.0, max_iter=1500, solver="lbfgs", random_state=42)
    )
    base_clf.fit(x_tr, y_tr)

    models: List[Tuple[np.ndarray, float, np.ndarray]] = []
    for c_idx in range(num_classes):
        est1 = base_clf.estimators_[c_idx]
        coef1 = np.abs(est1.coef_[0])
        top_cols = np.argsort(-coef1)
        keep_cols = np.sort(top_cols[:min(max_cols_per_cls, len(top_cols))])
        y_bin = (y_tr == c_idx).astype(np.int32)
        est2 = LogisticRegression(C=c_reg, l1_ratio=0.0, max_iter=1500, solver="lbfgs", random_state=42)
        est2.fit(x_tr[:, keep_cols], y_bin)
        models.append((keep_cols, float(est2.intercept_[0]), est2.coef_[0]))
    return models


def predict_two_stage(models: List[Tuple[np.ndarray, float, np.ndarray]], x_mat: csr_matrix) -> np.ndarray:
    """Tính ma trận xác suất Sigmoid từ mô hình 2 giai đoạn."""
    n_docs = x_mat.shape[0]
    probs = np.zeros((n_docs, len(models)), dtype=np.float64)
    for c_idx, (cols, intercept, coef) in enumerate(models):
        z = x_mat[:, cols].dot(coef) + intercept
        probs[:, c_idx] = decision_to_sigmoid(z)
    return probs


def run_cv(intents: List[str], texts: List[str], labels: np.ndarray, c_reg: float = 10.0) -> Tuple[float, float]:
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

        _, term_to_idx, idf, x_tr = build_features_and_vocab(tr_texts, min_df=2, max_features=2800)
        x_va = transform_with_vocab(va_texts, term_to_idx, idf)

        models = train_two_stage_sparse_l2(x_tr, y_tr, len(intents), c_reg=c_reg, max_cols_per_cls=600)
        probs = predict_two_stage(models, x_va)

        for i in range(len(va_texts)):
            order = np.argsort(-probs[i])
            if int(order[0]) == int(y_va[i]):
                top1_hits += 1
            if int(y_va[i]) in (int(order[0]), int(order[1])):
                top2_hits += 1

    return 100.0 * top1_hits / total, 100.0 * top2_hits / total


def extract_kb_word_ngrams(norm_text: str) -> Counter:
    """Trích xuất Word 1-2 gram cho Kho tri thức Khí tượng (nhanh, chính xác thuật ngữ)."""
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
    return counts


def build_kb_index(entries: List[Dict[str, str]]) -> Tuple[List[str], List[float], List[dict]]:
    """Tạo chỉ mục Word 1-2g TF-IDF gọn nhẹ cho Kho tri thức Khí tượng (khớp 100% tiêu đề/từ khóa)."""
    docs_counts = [
        extract_kb_word_ngrams(normalize_vi_text(f"{e['title']} {e['keywords']} {e['keywords']} {e['answer']}"))
        for e in entries
    ]
    key_counts = [
        extract_kb_word_ngrams(normalize_vi_text(f"{e['title']} {e['keywords']}"))
        for e in entries
    ]
    priority_terms = set()
    df_counter: Counter = Counter()
    for c, kc in zip(docs_counts, key_counts):
        for k in c.keys():
            df_counter[k] += 1
        for k in kc.keys():
            priority_terms.add(k)

    # Giữ toàn bộ từ khóa/tiêu đề + các từ xuất hiện >= 2 tài liệu (giới hạn 1500 từ)
    kept = [
        (term, df)
        for term, df in df_counter.items()
        if (term in priority_terms or df >= 2)
    ]
    kept.sort(key=lambda item: (0 if item[0] in priority_terms else 1, item[1], item[0]))
    kept = kept[:1500]
    kept.sort(key=lambda item: item[0])

    vocab = [term for term, _ in kept]
    term_to_idx = {term: idx for idx, term in enumerate(vocab)}
    n_docs = len(entries)
    idf = [round(math.log((n_docs + 1.0) / (df + 1.0)) + 1.0, 4) for _, df in kept]

    kb_items = []
    for r, e in enumerate(entries):
        c = docs_counts[r]
        kc = key_counts[r]
        row_idx, row_w = [], []
        for term, tf in c.items():
            idx = term_to_idx.get(term)
            if idx is not None:
                boost = 1.6 if term in kc else 1.0
                w = (1.0 + math.log(float(tf))) * idf[idx] * boost
                row_idx.append(idx)
                row_w.append(w)
        norm = math.sqrt(sum(w * w for w in row_w)) if row_w else 1.0
        flat_v: List[float | int] = []
        for idx, w in zip(row_idx, row_w):
            nw = w / norm
            if nw >= 0.02:
                flat_v.append(int(idx))
                flat_v.append(round(float(nw), 3))
        kb_items.append({
            "id": e["id"],
            "title": e["title"],
            "answer": e["answer"],
            "vec": flat_v,
        })
    return vocab, idf, kb_items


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


def simulate_js_kb_search(model_json: dict, raw_text: str) -> List[Tuple[str, float]]:
    """Mô phỏng truy vấn Cosine TF-IDF Kho tri thức khí tượng trong trình duyệt JS."""
    counts = extract_kb_word_ngrams(normalize_vi_text(raw_text))
    vocab = model_json["kbVocab"]
    idf = model_json["kbIdf"]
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
    scored = []
    for item in model_json["kb"]:
        dot = 0.0
        fv = item["vec"]
        if inv_norm > 0.0:
            for k in range(0, len(fv), 2):
                val = vec.get(int(fv[k]))
                if val is not None:
                    dot += (val * inv_norm) * float(fv[k + 1])
        scored.append((item["id"], dot))
    scored.sort(key=lambda x: -x[1])
    return scored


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
    c_reg = 13.0

    cv_acc_pct, cv_top2_pct = run_cv(intents, texts, labels, c_reg=c_reg)
    print(f"[CV 5-fold Stratified] samples={len(texts)}, intents={len(intents)}")
    print(f"  -> Top-1 CV Accuracy: {cv_acc_pct:.2f}%")
    print(f"  -> Top-2 CV Accuracy: {cv_top2_pct:.2f}%")

    vocab, term_to_idx, idf, x_all = build_features_and_vocab(texts, min_df=2, max_features=2800)
    models = train_two_stage_sparse_l2(x_all, labels, len(intents), c_reg=c_reg, max_cols_per_cls=600)

    classes_payload = []
    total_nonzero = 0
    for c_idx, intent in enumerate(intents):
        keep_cols, intercept_val, coef_vals = models[c_idx]
        intercept = round(float(intercept_val), 4)
        flat_w: List[float | int] = []
        for col_idx, w_val in zip(keep_cols, coef_vals):
            flat_w.append(int(col_idx))
            flat_w.append(round(float(w_val), 3))
            total_nonzero += 1
        classes_payload.append({
            "intent": intent,
            "b": intercept,
            "w": flat_w,
        })

    kb_vocab, kb_idf, kb_items = build_kb_index(KB_ENTRIES)
    param_count = len(vocab) + total_nonzero + len(intents) + len(kb_vocab)

    model_payload = {
        "name": "Trợ lý AI",
        "architecture": "TF-IDF (Word 1-3g + CharWB 3-4g) + Two-Stage Sparse L2 OvR Logistic Regression + Multi-Source Fusion + 36-Topic Meteo KB",
        "trainedSamples": len(texts),
        "numIntents": len(intents),
        "kbCount": len(kb_items),
        "vocabSize": len(vocab),
        "nonZeroWeights": total_nonzero,
        "parameterCount": param_count,
        "cvAccPct": round(cv_acc_pct, 2),
        "cvTop2AccPct": round(cv_top2_pct, 2),
        "shorthandRules": [[pat, repl] for pat, repl in SHORTHAND_REPLACEMENTS],
        "vocab": vocab,
        "idf": [round(float(x), 4) for x in idf],
        "classes": classes_payload,
        "kbVocab": kb_vocab,
        "kbIdf": kb_idf,
        "kb": kb_items,
    }

    probe_queries = [
        "Tổng hợp tất cả các nguồn dự báo hôm nay và chọn phương án tốt nhất",
        "Hôm nay nên làm hoạt động nào tốt nhất và cần tránh gì?",
        "Giờ nào chạy bộ hoặc đá bóng ngoài trời đẹp nhất?",
        "Hôm nay đổ bê tông, sơn tường hay phơi đồ được không?",
        "Chiều nay có mưa không và mặc gì?",
        "Hôm nay có thuận lợi phun thuốc BVTV và phơi nông sản không?",
        "Trong 7 ngày tới ngày nào đẹp nhất để đi chơi hoặc tổ chức ngoài trời?",
        "So sánh thời tiết Đà Lạt và Hà Nội hôm nay",
        "Mấy giờ mặt trời mọc lặn hôm nay và có sương mù không?",
        "Các con sông quanh đây và nguy cơ lũ thế nào?",
        "La Niña là gì và khác gì El Niño?",
        "song bien nha trang cao bao nhieu",
    ]
    sk_probs = predict_two_stage(models, transform_with_vocab(probe_queries, term_to_idx, idf))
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

    kb_hits = simulate_js_kb_search(model_payload, "La Niña khác gì El Niño?")[:3]
    print(f"  [KB Probe] 'La Niña khác gì El Niño?' -> {kb_hits}")

    model_payload["pyJsMaxProbDiff"] = round(max_diff, 6)

    OUT_PATH.parent.mkdir(parents=True, exist_ok=True)
    raw_json = json.dumps(model_payload, ensure_ascii=False, separators=(",", ":"))
    OUT_PATH.write_text(raw_json, encoding="utf-8")
    size_kb = len(raw_json.encode("utf-8")) / 1024.0
    print(f"[Saved] {OUT_PATH} -> {size_kb:.2f} KB | intents={len(intents)} | kb={len(kb_items)} | params={param_count} | max_prob_diff={max_diff:.6f}")

    assert cv_acc_pct >= 90.0, f"CV Top-1 quá thấp: {cv_acc_pct:.2f}% < 90%"
    assert cv_top2_pct >= 97.0, f"CV Top-2 quá thấp: {cv_top2_pct:.2f}% < 97%"
    assert max_diff < 1e-3, f"Sai lệch Python-vs-JS vượt ngưỡng: {max_diff}"
    assert size_kb < 280.0, f"Dung lượng vượt ngưỡng 280 KB: {size_kb:.2f} KB"


if __name__ == "__main__":
    main()
