#!/usr/bin/env bash
# Teste les migrations et les règles d'accès sur un Postgres local (sans Docker).
# Utilise `npx supabase test db` à la place si la pile Supabase locale tourne.
set -euo pipefail
cd "$(dirname "$0")/.."
DB=${TEST_DB:-app_test}
PSQL="psql -X -q -v ON_ERROR_STOP=1"
run() { if [ "$(id -un)" = root ]; then su postgres -c "$*"; else bash -c "$*"; fi; }
run "dropdb --if-exists $DB && createdb $DB"
for f in supabase/tests/shim/supabase_shim.sql supabase/migrations/*.sql; do
  run "$PSQL -d $DB -f '$PWD/$f'" > /dev/null
done
out=$(run "psql -X -q -d $DB -f '$PWD/supabase/tests/rls.test.sql'" 2>&1 || true)
echo "$out" | grep -E "^ *(ok|not ok|#|1\.\.)" || echo "$out"
if echo "$out" | grep -qE "not ok|ERROR|Looks like"; then echo "ÉCHEC"; exit 1; fi
echo "Tous les tests de la base passent."
