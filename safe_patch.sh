#!/bin/bash
mkdir -p .backup_pandawa
TS=$(date +%Y%m%d_%H%M%S)
cp index.html ".backup_pandawa/index_${TS}.html" 2>/dev/null
cp js/*.js ".backup_pandawa/" 2>/dev/null
echo "Backup aman tersimpan di .backup_pandawa/ ($TS)"
