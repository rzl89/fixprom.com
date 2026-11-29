"""Rebuild FlowStoryboard_Pro-Claude.zip with pure ASCII content (Claude upload fix)."""
import zipfile, os

zpath = 'public/FlowStoryboard_Pro-Claude.zip'

# Read existing zip
with zipfile.ZipFile(zpath, 'r') as z:
    skill_content = z.read('SKILL.md').decode('utf-8')
    readme_content = z.read('README-CLAUDE.md').decode('utf-8')

def clean_ascii(text):
    """Replace common Unicode chars with ASCII equivalents."""
    replacements = {
        '\u2014': ' - ',   # em dash
        '\u2013': '-',     # en dash
        '\u2018': "'",     # left single quote
        '\u2019': "'",     # right single quote
        '\u201c': '"',     # left double quote
        '\u201d': '"',     # right double quote
        '\u2026': '...',   # ellipsis
        '\u00e9': 'e',     # e with accent
        '\u00e0': 'a',     # a with accent
        '\u00e8': 'e',     # e with grave
        '\u00f9': 'u',     # u with grave
        '\u00e2': 'a',     # a with circumflex
        '\u00f4': 'o',     # o with circumflex
        '\u00ee': 'i',     # i with circumflex
        '\u00fc': 'u',     # u with umlaut
        '\u00e4': 'a',     # a with umlaut
        '\u00f6': 'o',     # o with umlaut
        '\u00e7': 'c',     # c with cedilla
        '\u00e1': 'a',     # a with acute
        '\u00ed': 'i',     # i with acute
        '\u00f3': 'o',     # o with acute
        '\u00fa': 'u',     # u with acute
        '\u00f1': 'n',     # n with tilde
        '\u00ab': '"',     # left guillemet
        '\u00bb': '"',     # right guillemet
        '\u2022': '-',     # bullet
        '\u00a0': ' ',     # non-breaking space
        '\u00b7': '*',     # middle dot
        '\u2192': '->',    # right arrow
        '\u2190': '<-',    # left arrow
        '\u2191': '^',     # up arrow
        '\u2193': 'v',     # down arrow
        '\u21d2': '=>',    # double right arrow
        '\u00d7': 'x',     # multiplication sign
        '\u00b0': 'deg',   # degree sign
        '\u00ae': '(R)',   # registered trademark
        '\u2122': '(TM)',  # trademark
        '\u00a9': '(C)',   # copyright
    }
    for char, replacement in replacements.items():
        text = text.replace(char, replacement)
    return text

skill_clean = clean_ascii(skill_content)
readme_clean = clean_ascii(readme_content)

# Verify no non-ASCII remains
remaining_skill = [(i+1, hex(ord(c)), c) for i, c in enumerate(skill_clean) if ord(c) > 127]
remaining_readme = [(i+1, hex(ord(c)), c) for i, c in enumerate(readme_clean) if ord(c) > 127]

print('Non-ASCII in SKILL.md:', 'NONE - CLEAN!' if not remaining_skill else remaining_skill[:10])
print('Non-ASCII in README-CLAUDE.md:', 'NONE - CLEAN!' if not remaining_readme else remaining_readme[:10])

if remaining_skill or remaining_readme:
    print("ERROR: Still have non-ASCII chars! Fix manually.")
    exit(1)

# Write new ZIP with ASCII-only content
with zipfile.ZipFile(zpath, 'w', compression=zipfile.ZIP_DEFLATED) as z:
    info_skill = zipfile.ZipInfo('SKILL.md')
    info_skill.compress_type = zipfile.ZIP_DEFLATED
    z.writestr(info_skill, skill_clean.encode('ascii'))

    info_readme = zipfile.ZipInfo('README-CLAUDE.md')
    info_readme.compress_type = zipfile.ZIP_DEFLATED
    z.writestr(info_readme, readme_clean.encode('ascii'))

print('ZIP rebuilt successfully:', os.path.getsize(zpath), 'bytes')

# Final verify
print()
print('=== Final Verification ===')
with zipfile.ZipFile(zpath, 'r') as z:
    for info in z.infolist():
        content = z.read(info.filename)
        non_ascii = [b for b in content if b > 127]
        print(f'{info.filename}: {len(content)} bytes, non-ASCII bytes: {"NONE" if not non_ascii else non_ascii}')

print()
print('SUCCESS: ZIP is ready for Claude upload.')
