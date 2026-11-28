#!/usr/bin/env python3
"""Builds the public web copy of the resume.

Compiles the Typst source with the phone number removed (the site is public) and writes the PDF
to public/resume/. The original resume.typ / resume.pdf are never modified.

Usage: python3 scripts/build-resume.py [path/to/resume-dir]
Needs: typst (brew install typst) and the Mulish fonts in <resume-dir>/fonts.
"""

import re
import shutil
import subprocess
import sys
import tempfile
from pathlib import Path

root = Path(__file__).resolve().parent.parent
source_dir = Path(sys.argv[1]).expanduser() if len(sys.argv) > 1 else Path('~/Desktop/resume-typst').expanduser()
source = source_dir / 'resume.typ'
fonts = source_dir / 'fonts'
out = root / 'public' / 'resume' / 'Aniruddha-Kotal-Resume.pdf'

if not source.exists():
    sys.exit(f'Missing {source}')
if not fonts.exists():
    sys.exit(f'Missing fonts folder {fonts} (Mulish TTFs are required, or the font falls back)')

text = source.read_text(encoding='utf-8')

# Drop the "tel:" link and the bullet separator that follows it.
stripped, count = re.subn(r'#link\("tel:[^"]*"\)\[[^\]]*\]\s*•\s*', '', text)
if count != 1:
    sys.exit(f'Expected to remove exactly one phone link, removed {count}. Check resume.typ.')
if re.search(r'\+?\d[\d\s-]{8,}\d', stripped.split('// ---------- Summary')[0]):
    sys.exit('A phone-like number is still present in the header.')

out.parent.mkdir(parents=True, exist_ok=True)
with tempfile.TemporaryDirectory() as tmp:
    tmp_dir = Path(tmp)
    (tmp_dir / 'resume.typ').write_text(stripped, encoding='utf-8')
    shutil.copytree(fonts, tmp_dir / 'fonts')
    subprocess.run(
        ['typst', 'compile', '--font-path', str(tmp_dir / 'fonts'), str(tmp_dir / 'resume.typ'), str(out)],
        check=True,
    )

print(f'Wrote {out.relative_to(root)} ({out.stat().st_size // 1024} KB)')
