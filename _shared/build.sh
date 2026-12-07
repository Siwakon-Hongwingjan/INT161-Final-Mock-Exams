#!/usr/bin/env bash
# สร้าง starter/ (= template ข้อสอบจริง; ชุดที่มี auth เพิ่ม jose), tests/harness.mjs, exam-spec.md จาก _shared
# usage: bash _shared/build.sh <exam-dir> <spec-source> <db_name>
# ไม่เขียนทับ starter/ ที่มีอยู่ (กันงานหาย)
set -euo pipefail
here=$(cd "$(dirname "$0")" && pwd)
tpl="$here/../../final-exam-for-6812346789"
exam=$1; spec=$2; db=$3
mkdir -p "$exam/tests"
if [ -e "$exam/starter" ]; then
  echo "skip $exam/starter (มีอยู่แล้ว)"
else
  mkdir -p "$exam/starter"
  cp -r "$tpl/src" "$tpl/prisma" "$tpl/prisma7.config.ts" "$tpl/.gitignore" "$exam/starter/"
  cp "$here/template-lock/package.json" "$here/template-lock/package-lock.json" "$exam/starter/"
  find "$exam/starter" -name .DS_Store -delete
  cat > "$exam/starter/.env.example" <<ENV
DATABASE_URL="mysql://root:password@localhost:3306/$db"
DB_HOST=localhost
DB_PORT=3306
DB_USER=root
DB_PASSWORD=password
DB_NAME=$db

JWT_SECRET=int161-final-mock-secret-0123456789
JWT_ISSUER=https://auth.int161.local/realms/mock
JWT_AUDIENCE=int161-api
ENV
fi
cp "$here/tests/harness.mjs" "$here/tests/make-token.mjs" "$exam/tests/"
common_file=spec-common.md
if grep -q 'COMMON-NOAUTH' "$here/specs/$spec"; then     # ชุดไม่มี auth
  common_file=spec-common-noauth.md
  rm -f "$exam/tests/make-token.mjs"
  sed -i '/^JWT_/d' "$exam/starter/.env.example"
  (cd "$exam/starter" && ! grep -q '"jose"' package.json || npm uninstall jose --package-lock-only)
fi
common=$(sed "s/__DB_NAME__/$db/g" "$here/$common_file")
c="$common" awk '/<!-- COMMON(-NOAUTH)? -->/{print ENVIRON["c"]; next} {print}' "$here/specs/$spec" > "$exam/exam-spec.md"
echo "built $exam"
