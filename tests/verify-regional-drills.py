#!/usr/bin/env python3
"""Verify the published factual references against their linked PDF editions.

Run: python -m pip install PyMuPDF
     python tests/verify-regional-drills.py --cache-dir /tmp/yanxi-source-pdfs
Add --paper js-2024-a to check only that paper. Requires Node and internet on
first use. The cache holds PDFs locally. The project does not distribute them.

Preparation: the original import located question numbers, section headings,
lettered choices and numbered reference answers in Poppler's physical-page
layout output. Rows with explicit source gaps, conflicting answers or
unverified image-dependent prompts were withheld. Selected illustrated items
were separately inspected as rendered pages. Section labels follow the paper
as administered, including older papers featuring politics under 常识判断.

This check independently uses MuPDF to verify the printed question number
and the exact, explicitly numbered answer on the two cited physical pages.
The SHA-256 check prevents a replaced edition from silently changing the keys.
"""

import argparse
from concurrent.futures import ThreadPoolExecutor
from functools import lru_cache
import hashlib
import json
from pathlib import Path
import re
import subprocess
import tempfile
import unicodedata
from urllib.request import Request, urlopen

import pymupdf


ROOT = Path(__file__).resolve().parents[1]


def load_catalog():
    program = """
      import {regionalDrills, regionalDrillPapers} from './data/regional-drills.js';
      console.log(JSON.stringify({items: regionalDrills, papers: regionalDrillPapers}));
    """
    return json.loads(subprocess.check_output(
        ['node', '--input-type=module', '-e', program], cwd=ROOT
    ))


def pin_document(paper, cache):
    # A title or print edition can change without the URL changing.
    digest = paper['sha256']
    stored = cache / (digest + '.pdf')
    if not stored.exists():
        req = Request(paper['url'], headers={'User-Agent': 'Yanxi-PDF-index-verification/1.0'})
        with urlopen(req, timeout=60) as response:
            data = response.read()
        if hashlib.sha256(data).hexdigest() != digest:
            raise ValueError(f"Source edition changed: {paper['url']}")
        with tempfile.NamedTemporaryFile(dir=cache, delete=False) as temp:
            temp.write(data)
        Path(temp.name).replace(stored)
    if hashlib.sha256(stored.read_bytes()).hexdigest() != digest:
        raise ValueError(f'Cached PDF hash differs: {stored}')
    return stored


def physical_page(url):
    return int(url.rsplit('#page=', 1)[1])


def verify_pdf(path, items):
    with pymupdf.open(path) as doc:
        @lru_cache(maxsize=None)
        def texts(page):
            if not 1 <= page <= len(doc):
                raise ValueError(f'Invalid physical page {page} in {path}')
            return [unicodedata.normalize('NFKC', doc[page - 1].get_text(sort=order))
                    for order in (True, False)]

        for row in items:
            no = str(row['questionNo'])
            printed_no = re.compile(r'(?m)^\s*' + no + r'\s*[.、]')
            letter = 'ABCD'[row['answer']]
            printed_answer = re.compile(
                r'(?<!\d)' + no + r'\s*[.、]\s*【\s*(?:参考)?答案\s*】\s*' + letter
            )
            for field, expected in [('pageUrl', printed_no), ('keyUrl', printed_answer)]:
                page = physical_page(row[field])
                if not any(expected.search(t) for t in texts(page)):
                    raise ValueError(f"{row['id']}: {expected.pattern} missing on {field} page {page}")
            if 'materialUrl' in row:
                page = physical_page(row['materialUrl'])
                compact = [re.sub(r'\s+', '', t) for t in texts(page)]
                ranges = [(int(a), int(b)) for text in compact
                          for a, b in re.findall(r'(?:回答|完成|作答|解答)第?(\d+)[~～至—–－-](\d+)[题小]', text)]
                if not any(a <= int(no) <= b for a, b in ranges):
                    raise ValueError(f"{row['id']}: no inclusive reading range on page {page}")


def main():
    args = argparse.ArgumentParser(description=__doc__)
    args.add_argument('--cache-dir', required=True, type=Path)
    args.add_argument('--paper', help='verify a single paper ID')
    opts = args.parse_args()
    opts.cache_dir.mkdir(parents=True, exist_ok=True)
    catalog = load_catalog()
    selected = [p for p in catalog['papers'] if not opts.paper or p['id'] == opts.paper]
    if not selected:
        args.error('Unknown paper ID')
    paper_keys = {p['id']: p['sha256'] for p in selected}
    files = {p['sha256']: p for p in selected}
    by_file = {digest: [] for digest in files}
    for item in catalog['items']:
        if item['paperId'] in paper_keys:
            by_file[paper_keys[item['paperId']]].append(item)
    # Downloads are independent. MuPDF extraction runs sequentially.
    with ThreadPoolExecutor(max_workers=3) as pool:
        local = list(pool.map(lambda p: pin_document(p, opts.cache_dir), files.values()))
    for path, digest in zip(local, files):
        verify_pdf(path, by_file[digest])
    print(f"Verified {sum(map(len, by_file.values()))} questions, "
          f"{len(selected)} papers, {len(files)} distinct PDF editions.")


if __name__ == '__main__':
    main()
