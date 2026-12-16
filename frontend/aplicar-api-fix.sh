#!/bin/bash
set -e

API_FILE="src/lib/api.ts"
cp "$API_FILE" "$API_FILE.bak"

python3 - "$API_FILE" <<'PY'
import sys
p = sys.argv[1]
s = open(p).read()
old = "const API_URL = 'https://acompanhantevipp.com';"
new = "const API_URL = process.env.NEXT_PUBLIC_API_URL || 'https://acompanhantevipp.com';"
if old in s:
    s = s.replace(old, new, 1)
    open(p,'w').write(s)
    print("✅ api.ts atualizado")
else:
    print("⚠️ linha não encontrada — verifique manualmente")
PY

rm -rf .next
echo "✅ cache limpo"
echo ""
echo "Agora rode: npm run dev"
