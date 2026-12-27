#!/usr/bin/env bash
# Đẩy BẢNG NGUỒN + nhãn ngoài Facebook của bộ thu lên kho (phiếu g521f). Bộ thu gọi sau mỗi lượt trưa và tối.
# Dùng bản clone riêng, không đụng thư mục làm việc. Không ép đẩy, không bỏ thay đổi nào. Không LLM, không gọi Open-Meteo.
# Bảng: data/observations/sources-status.json. Nhãn: data/observations/web-discover-reports.json (nguồn BÓNG, calibrate in riêng).
# Nhãn nhập hỏng thì bảng vẫn được đẩy, nhưng thoát 1 để bên gọi báo.
set -uo pipefail
R="${CH_NGUON_DIR:-$HOME/.local/share/cloudhunter-nguon}"
THU="${CH_MXH_CODE:-$HOME/Desktop/BDS/cloudhunter-mxh}"
KHO="${CH_MXH_KHO:-/srv/data/cloudhunter-mxh}"
GOC="${CH_NGUON_REMOTE:-$(git -C "$(dirname "$0")/.." remote get-url origin)}"
export PATH=/usr/bin:/bin:/usr/local/bin
[ -d "$R/.git" ] || git clone -q --single-branch --branch main "$GOC" "$R" || exit 1
cd "$R" || exit 1
[ -e node_modules ] || ln -s "$HOME/.local/share/cloudhunter-snapshot/node_modules" node_modules
git config user.name "cloudhunter-snapshot-local"; git config user.email "cloudhunter-snapshot-local@users.noreply.github.com"
# Còn thay đổi lạ trong bản clone thì dừng cho người xem. Commit lượt trước chưa đẩy được thì mang theo.
[ -z "$(git status --porcelain --untracked-files=no)" ] || { echo "❌ bản clone $R còn thay đổi chưa commit, cần người xem"; exit 1; }
keo() { git pull -q --rebase origin main || { git rebase --abort 2>/dev/null; return 1; }; }
ok=0; for try in 1 2 3; do keo && ok=1 && break; sleep "${CH_NGUON_CHO:-20}"; done
[ $ok = 1 ] || { echo "❌ không lấy được bản mới"; exit 1; }
B=data/observations/sources-status.json; N=data/observations/web-discover-reports.json
/usr/bin/python3 "$THU/bang_nguon.py" --app "$R" --kho "$KHO" --ra "$R/$B" || { echo "❌ không dựng được bảng nguồn"; exit 1; }
rc=0
# Bản nhập chỉ ghi tệp ở bước cuối, nên hỏng thì tệp nhãn vẫn nguyên.
npx --no-install vite-node scripts/import-web-discover.ts "$KHO/ngoai-fb/nhan-ngoai-fb.json" || { echo "❌ nhập nhãn web hỏng, chỉ đẩy bảng"; rc=1; }
git add -- "$B"; [ -f "$N" ] && git add -- "$N"
git diff --cached --quiet || git commit -q -m "bảng nguồn $(TZ=Asia/Ho_Chi_Minh date '+%F %H:%M') [máy nhà]" || exit 1
for try in 1 2 3; do
  keo && git push -q origin HEAD:main && { echo "✅ đã đẩy bảng nguồn"; exit $rc; }
  sleep "${CH_NGUON_CHO:-20}"
done
echo "❌ không đẩy được"; exit 1
