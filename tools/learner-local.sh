#!/usr/bin/env bash
# VÒNG ĐÊM bản bóng học learner-v1 (g43df). Chạy trên bản clone của kênh chụp, sau vòng đối chiếu agy. Thoát 1 = LỖI ĐO. KHÔNG --force.
set -uo pipefail
R="${CH_SNAP_DIR:-$HOME/.local/share/cloudhunter-snapshot}"
export PATH=/usr/bin:/bin:/usr/local/bin
cd "$R" || exit 1
for try in 1 2 3; do git fetch -q origin main && git reset -q --hard origin/main && break; sleep 30; done
npx --no-install vite-node scripts/learner-loop.ts; rc=$?
[ "$rc" = 0 ] || { echo "❌ vòng học thoát mã $rc, không commit"; exit "$rc"; }
git config user.name "cloudhunter-snapshot-local"; git config user.email "cloudhunter-snapshot-local@users.noreply.github.com"
git add data/learner
git diff --cached --quiet && { echo "không có gì mới"; exit 0; }
git commit -q -m "bản bóng học $(TZ=Asia/Ho_Chi_Minh date +%F) [máy nhà]"
for try in 1 2 3; do
  git pull -q --rebase origin main && git push -q origin HEAD:main && break
  git rebase --abort 2>/dev/null; sleep 20; [ "$try" = 3 ] && { echo "❌ không đẩy được"; exit 1; }
done
echo "✅ xong"
