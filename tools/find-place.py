#!/usr/bin/env python3
"""Tìm toạ độ địa danh trên Google Maps, thử cả các cách viết đọc giống nhau.

Vì sao có (01/01/2027, phiếu g5eda): tra "Tà Dông" ở OSM và web không ra, nhưng Google Maps có
"Đỉnh Tà rông 2650m" - tên tiếng dân tộc được mỗi người viết một kiểu (d/r/gi). Phải tìm KÈM
khung nhìn quanh xã, tìm không có khung nhìn thì Google không trả ra điểm này.

Chạy: pw-python tools/find-place.py "Tà Dông" 21.6 104.25
(lat lon = trung tâm xã/huyện nhắc trong bài). Chỉ in kết quả, KHÔNG ghi thư viện.
"""
import re
import sys
import urllib.parse

from playwright.sync_api import sync_playwright

SWAPS = [('d', 'r', 'gi', 'đ'), ('ch', 'tr'), ('s', 'x'), ('l', 'n')]


def variants(name, limit=8):
    """Đổi phụ âm đầu từng chữ một; cách viết gốc đứng đầu."""
    words, out = name.split(), [name]
    for group in SWAPS:
        for i, w in enumerate(words):
            low = w.lower()
            head = next((g for g in sorted(group, key=len, reverse=True) if low.startswith(g)), None)
            if head is None or low in ('đỉnh', 'núi', 'đèo', 'đồi', 'bản'):
                continue
            for other in group:
                if other == head:
                    continue
                new = other + w[len(head):]
                if w[0].isupper():
                    new = new[0].upper() + new[1:]
                out.append(' '.join(words[:i] + [new] + words[i + 1:]))
    return list(dict.fromkeys(out))[:limit]


def main():
    name, lat, lon = sys.argv[1], float(sys.argv[2]), float(sys.argv[3])
    with sync_playwright() as p:
        browser = p.chromium.launch(headless=True)
        page = browser.new_page(locale='vi-VN')
        for q in variants(name):
            page.goto(f'https://www.google.com/maps/search/{urllib.parse.quote(q)}/@{lat},{lon},13z?hl=vi',
                      wait_until='domcontentloaded', timeout=60000)
            page.wait_for_timeout(6000)  # nhịp người thật, đừng rút ngắn
            print(f'== {q}')
            if '/maps/place/' in page.url:  # Google nhảy thẳng vào một điểm
                hits = [(page.title().replace(' - Google Maps', ''), page.url)]
            else:
                hits = [(a.get_attribute('aria-label'), a.get_attribute('href'))
                        for a in page.locator('a[href*="/maps/place/"]').all()[:8]]
            for label, href in hits:
                m = re.search(r'!3d(-?[\d.]+)!4d(-?[\d.]+)', href or '')
                if m:
                    print(f'   {label}  {m.group(1)}, {m.group(2)}')
        browser.close()


if __name__ == '__main__':
    main()
