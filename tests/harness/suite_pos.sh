#!/usr/bin/env bash
# (B1860 «انشئ فحص شامل كامل تجرب كل شيء» · B1884) الفحص الشامل لنقطة البيع وإدارتها: كلّ t_pos_* + المرتجع + العمولات + السحب.
# الاستعمال: bash tests/harness/suite_pos.sh   (لازم سيرفر 8765 + mock 8197 شغّالين — شوف README)
# بالتوازي: SHARD=0/3 BASE_PORT=… MOCK_PORT=… (كلّ قسم mock لحاله — الاختبارات بتشترك بالبيانات)
cd "$(dirname "$0")/../.."
pass=0; fail=0; failed=()
for f in $(ls tests/harness/ | grep -E '^t_(pos|adv_pos|a1209_pos|refund|serial_return|admin_pos|adv_commission)' | sed 's/\.js$//' | sort | awk -v s="${SHARD:-0/1}" 'BEGIN{split(s,a,"/")} NR%a[2]==a[1]'); do
  r=$(timeout 280 node tests/harness/$f.js 2>&1)
  if echo "$r" | grep -qE "ALL PASS|كلّ الفحوص نجحت" && ! echo "$r" | grep -qE "^FAIL|^ *✘"; then pass=$((pass+1)); echo "✔ $f"; else fail=$((fail+1)); failed+=("$f"); echo "✘ $f: $(echo "$r" | grep -E '✘|FAIL|Error' | head -2 | tr '\n' ' ' | cut -c1-200)"; fi
done
echo "== suite_pos: $pass نجح · $fail فشل ${failed[*]}"
[ $fail -eq 0 ]
