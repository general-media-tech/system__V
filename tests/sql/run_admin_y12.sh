#!/bin/bash
# بيشغّل Postgres مؤقّت (بينمحى بالآخر) وبيجرّب عليه الدوالّ الحقيقية: bash tests/sql/run_admin_y12.sh
B=$(ls -d /usr/lib/postgresql/*/bin 2>/dev/null | tail -1); [ -z "$B" ] && { echo "ما في Postgres هون — تخطّي"; exit 0; }
D=$(mktemp -d /tmp/gmtpg.XXXXXX); R=$(cd "$(dirname "$0")/../.." && pwd); U=""; [ "$(id -u)" = 0 ] && { U="runuser -u postgres --"; chown postgres "$D"; }
mkdir "$D/s" && cp -r "$R/tests/sql" "$D/s/t" ; mkdir -p "$D/s/tests" "$D/s/tools"; cp -r "$R/tests/sql" "$D/s/tests/sql"; cp -r "$R/tools/sql" "$D/s/tools/sql"; chmod -R a+rX "$D"
$U "$B/initdb" -D "$D/d" -A trust -E UTF8 --locale=C.UTF-8 >/dev/null || exit 2
$U "$B/pg_ctl" -D "$D/d" -o "-k $D -c listen_addresses=''" -w start >/dev/null || exit 2
O=$($U "$B/psql" -h "$D" -U postgres -X -q -f "$D/s/tests/sql/admin_y12.sql" 2>&1 | sed 's/^psql:[^ ]* //'); $U "$B/pg_ctl" -D "$D/d" -m immediate stop >/dev/null
rm -rf -- "$D"; echo "$O" | grep -v "does not exist, skipping"; if echo "$O" | grep -q "FAIL\|ERROR\|غير متوقَّع"; then echo FAIL; exit 1; fi; echo "ALL PASS ($(echo "$O" | grep -c ✔))"
