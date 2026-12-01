#!/usr/bin/env bash
# Ejecuta SQL en el proyecto Supabase de producción vía Management API (requiere token configurado).
REF=${SUPABASE_REF:-shjzeppllhivrcfeabmg}
python3 -c "import json,sys;print(json.dumps({'query':sys.argv[1]}))" "$1" | curl -s -X POST "https://api.supabase.com/v1/projects/$REF/database/query" -H 'Content-Type: application/json' --data @-
