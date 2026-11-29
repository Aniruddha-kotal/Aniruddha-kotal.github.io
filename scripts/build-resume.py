#!/usr/bin/env python3
"""Builds the downloadable resume for the site from the Typst source.

Compiles resume.typ and writes the PDF to public/resume/. The original resume.typ / resume.pdf are
never modified. The PDF is built exactly as written, phone number included.

Usage:
  python3 scripts/build-resume.py [path/to/resume-dir] [--no-phone]

  --no-phone   build a copy with the phone number removed (the header's tel: link and its bullet)

Needs: typst (brew install typst) and the Mulish fonts in <resume-dir>/fonts.
Tip: if you only want to publish the PDF you already compiled, copy resume.pdf over
public/resume/Aniruddha-Kotal-Resume.pdf instead.
"""

import re
import shutil
import subprocess
import sys
import tempfile
from pathlib import Path

args = [a for a in sys.argv[1:] if not a.startswith('--')]
no_phone = '--no-phone' in sys.argv[1:]

root = Path(__file__).resolve().parent.parent
source_dir = Path(args[0]).expanduser() if args else Path('~/Desktop/resume-typst').expanduser()
source = source_dir / 'resume.typ'
fonts = source_dir / 'fonts'
out = root / 'public' / 'resume' / 'Aniruddha-Kotal-Resume.pdf'

if not source.exists():
    sys.exit(f'Missing {source}')
if not fonts.exists():
    sys.exit(f'Missing fonts folder {fonts} (Mulish TTFs are required, or the font falls back)')

text = source.read_text(encoding='utf-8')

if no_phone:
    # Drop the "tel:" link and the bullet separator that follows it.
    text, count = re.subn(r'#link\("tel:[^"]*"\)\[[^\]]*\]\s*•\s*', '', text)
    if count != 1:
        sys.exit(f'Expected to remove exactly one phone link, removed {count}. Check resume.typ.')

out.parent.mkdir(parents=True, exist_ok=True)
with tempfile.TemporaryDirectory() as tmp:
    tmp_dir = Path(tmp)
    (tmp_dir / 'resume.typ').write_text(text, encoding='utf-8')
    shutil.copytree(fonts, tmp_dir / 'fonts')
    subprocess.run(
        ['typst', 'compile', '--font-path', str(tmp_dir / 'fonts'), str(tmp_dir / 'resume.typ'), str(out)],
        check=True,
    )

variant = 'without phone number' if no_phone else 'with phone number'
print(f'Wrote {out.relative_to(root)} ({out.stat().st_size // 1024} KB, {variant})')
