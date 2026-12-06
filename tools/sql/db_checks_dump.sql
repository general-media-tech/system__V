-- (A1382) يطلّع قيود CHECK «القيمة من قائمة» بالقاعدة الحيّة ⇐ انسخ النتيجة لـtests/harness/db_checks.json (الـmock بيطبّقها)
select c.conrelid::regclass::text tbl, c.conname, pg_get_constraintdef(c.oid) def
from pg_constraint c join pg_namespace n on n.oid = c.connamespace
where n.nspname = 'public' and c.contype = 'c' and pg_get_constraintdef(c.oid) ~ '(= ANY|= '''')'
order by 1;
