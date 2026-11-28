#!/usr/bin/env python3
"""Count source lines two code trees have in common (whitespace-normalised, lines of 25+ characters, comments skipped).
   python3 tools/shared_lines.py <this repo's src> <other repo>     e.g. after: git clone https://github.com/swiftbotlabs/clerk /tmp/clerk"""
import os, re, sys
EXT = ('.ts', '.js', '.mjs', '.cjs', '.py', '.sol')
def lines(root):
    out = {}
    for dp, dn, fn in os.walk(root):
        dn[:] = [d for d in dn if d not in ('node_modules', '.git', 'lib', 'out', 'cache', 'broadcast', '__pycache__')]
        for f in fn:
            if not f.endswith(EXT): continue
            p = os.path.join(dp, f)
            for l in open(p, errors='ignore'):
                n = re.sub(r'\s+', ' ', l).strip()
                if len(n) >= 25 and not n.startswith(('//', '#', '*', '/*')): out.setdefault(n, set()).add(os.path.relpath(p, root))
    return out
a, b = lines(sys.argv[1]), lines(sys.argv[2])
common = sorted(set(a) & set(b))
print(f"{len(a)} distinct lines in {sys.argv[1]}, {len(b)} in {sys.argv[2]}, {len(common)} in common")
for c in common: print("  ", c[:140])
