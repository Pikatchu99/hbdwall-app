#!/bin/sh
set -eu
# Sans pipefail, un pg_dump en échec serait masqué par le succès de gzip.
set -o pipefail

fail() {
  echo "[$(date)] ERREUR backup : $1" >&2
  exit 1
}

for VAR in PGPASSWORD AWS_ACCESS_KEY_ID AWS_SECRET_ACCESS_KEY R2_ACCOUNT_ID R2_BACKUP_BUCKET_NAME; do
  eval "VALUE=\${$VAR:-}"
  [ -n "$VALUE" ] || fail "variable $VAR absente"
done

DATE=$(date +%Y-%m-%d_%H-%M)
DUMP_FILE="/tmp/hbdwall_${DATE}.sql.gz"
trap 'rm -f "$DUMP_FILE"' EXIT

pg_dump -h postgres -U hbdwall hbdwall | gzip > "$DUMP_FILE" || fail "pg_dump a échoué, rien n'a été envoyé"

# pg_dump termine toujours un dump complet par ce marqueur.
gzip -dc "$DUMP_FILE" | tail -n 20 | grep "PostgreSQL database dump complete" > /dev/null \
  || fail "dump vide ou incomplet, rien n'a été envoyé"

# Bucket privé dédié : R2_BUCKET_NAME (photos) est servi publiquement.
aws s3 cp "$DUMP_FILE" \
  "s3://${R2_BACKUP_BUCKET_NAME}/backups/$(basename "$DUMP_FILE")" \
  --endpoint-url "https://${R2_ACCOUNT_ID}.r2.cloudflarestorage.com" \
  --no-progress || fail "envoi vers R2 échoué"

echo "[$(date)] Backup: $(basename "$DUMP_FILE")"
