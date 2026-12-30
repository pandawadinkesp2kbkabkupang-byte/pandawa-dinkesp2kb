#!/bin/bash
cd ~/Downloads/PANDAWA-DINKESP2KB-LOCAL
VER=$(date +%s)
python3 -c "import re; p='index.html'; s=open(p).read(); s=re.sub(r'(src=\"js/[a-z]+\.js)(\?v=\d+)?(\")', r'\1?v=$VER\3', s); open(p,'w').write(s)"
npx wrangler pages deploy . --project-name=pandawa-dinkesp2kb --commit-dirty=true
