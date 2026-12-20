#!/usr/bin/env python3
"""Text-only sanitizer for saved SAT/Babel HTML samples. No network access.
Usage: python3 tools/sanitize_carrier_sample.py INPUT.html OUTPUT.html --company sat|babel
Only textual values are changed; tags, attributes, classes and element order are retained.
"""
from __future__ import annotations
import argparse, html, re
from pathlib import Path

TOKEN_KEYS = r'(?:access[_-]?token|refresh[_-]?token|token|csrf(?:token)?|nonce|session(?:id)?|session[_-]?key|cookie|authorization|auth)'

def sanitize(src: str, company: str) -> str:
    prefix = 'SAT000000001' if company == 'sat' else 'BAB000000001'
    # Remove credential-bearing attribute values without removing the attribute itself.
    src = re.sub(r'(?i)(\b(?:' + TOKEN_KEYS + r')\s*=\s*)(["\']).*?\2', r'\1"REDACTED"', src)
    # Remove credential query parameters in URLs and inline scripts.
    src = re.sub(r'(?i)([?&](?:' + TOKEN_KEYS + r')=)[^&"\'\s<>]+', r'\1REDACTED', src)
    # Email addresses and common phone formats.
    src = re.sub(r'(?i)\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b', 'redacted@example.invalid', src)
    src = re.sub(r'(?<!\w)\+?\d[\d\s().-]{7,}\d(?!\w)', '0000000000', src)
    # Carrier tracking identifiers, including IDs embedded in URLs / serialized state.
    src = re.sub(r'(?i)\b(?:SAT|BAB|BBL)[-_ ]?\d{6,}\b', prefix, src)
    # Replace values of common recipient/name fields while preserving markup.
    patterns = [
        r'(?is)(<(?:input|textarea)[^>]*(?:name|id)=["\'][^"\']*(?:receiver|recipient|customer|consignee|name)[^"\']*["\'][^>]*value=["\'])[^"\']*(["\'])',
        r'(?is)(<(?:span|div|p|td)[^>]*(?:class|id)=["\'][^"\']*(?:receiver|recipient|customer|consignee|recipient-name)[^"\']*["\'][^>]*>)[^<]{1,100}(</(?:span|div|p|td)>)',
    ]
    for pat in patterns:
        src = re.sub(pat, lambda m: m.group(1) + 'مستلم تجريبي' + m.group(2), src)
    # Obvious monetary values and address-like fields in labeled text.
    src = re.sub(r'(?i)(\b(?:amount|total|price|fee|cost)\s*[:=]\s*)(?:\$|€|د\.?[إي]?|ل\.س)?\s*\d+(?:[.,]\d+)?', lambda m: m.group(1) + '0', src)
    src = re.sub(r'(?i)(\b(?:address|العنوان)\s*[:=]\s*)[^<\r\n]{1,160}', r'\1عنوان تجريبي', src)
    return src

def main() -> int:
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument('input', type=Path); ap.add_argument('output', type=Path)
    ap.add_argument('--company', choices=('sat','babel'), required=True)
    args = ap.parse_args()
    raw = args.input.read_text(encoding='utf-8', errors='replace')
    cleaned = sanitize(raw, args.company)
    args.output.parent.mkdir(parents=True, exist_ok=True)
    args.output.write_text(cleaned, encoding='utf-8')
    print(f'تم تنظيف النص فقط: {args.output} ({len(cleaned.encode("utf-8"))} bytes)')
    return 0
if __name__ == '__main__': raise SystemExit(main())
