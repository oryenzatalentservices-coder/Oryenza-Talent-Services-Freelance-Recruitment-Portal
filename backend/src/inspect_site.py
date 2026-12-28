import urllib.request
import ssl
import re

ctx = ssl.create_default_context()
ctx.check_hostname = False
ctx.verify_mode = ssl.CERT_NONE

req = urllib.request.Request(
    'https://www.oryenza.in/assets/index-BmJD3qq1.js',
    headers={'User-Agent': 'Mozilla/5.0'}
)
with urllib.request.urlopen(req, context=ctx, timeout=15) as res:
    js = res.read().decode('utf-8', errors='ignore')

# Search for navigation items, sections, headers, tagline
keywords = ['win with', 'executive search', 'permanent staffing', 'contract', 'surat', 'about', 'services', 'contact', 'why choose', 'stats', 'clients', 'industries']
found_phrases = set()

for kw in keywords:
    for m in re.finditer(rf'([^\"]{{0,40}}{kw}[^\"]{{0,40}})', js, re.IGNORECASE):
        found_phrases.add(m.group(0).strip())

print("Found snippets:")
for p in sorted(list(found_phrases))[:40]:
    print(" -", p)
