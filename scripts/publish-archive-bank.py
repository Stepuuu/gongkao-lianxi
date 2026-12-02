#!/usr/bin/env python3
"""Rebuild the directly answerable archive from pinned PDF editions.

Use --index for one or more reviewed JSON indexes, --cache-dir for PDF files,
--download to fetch absent pinned editions. Each PDF is SHA-256 checked again by
the renderer. Only questions with verified answer and complete crops are emitted.
The default index is the portable record produced by the previous successful run.
"""
import argparse
from collections import Counter
import hashlib
import json
from pathlib import Path
import subprocess
import sys
import tempfile
from urllib.request import Request, urlopen

ROOT = Path(__file__).resolve().parents[1]


def write_atomic(path, text):
    path.parent.mkdir(parents=True, exist_ok=True)
    with tempfile.NamedTemporaryFile('w', encoding='utf8', dir=path.parent, delete=False) as handle:
        handle.write(text)
        temporary = Path(handle.name)
    temporary.replace(path)


def document_url(url):
    return url.split('#', 1)[0]


def pin_document(row, prefix, cache, download):
    path_key, sha_key, url_key = ('pdf', 'sha256', 'sourceUrl') if not prefix else ('keyPdf', 'keySha256', 'keySourceUrl')
    digest = row[sha_key]
    stored = Path(row[path_key]) if row.get(path_key) and Path(row[path_key]).exists() else cache / (digest + '.pdf')
    if not stored.exists():
        if not download:
            raise ValueError('Missing cached PDF ' + digest + '; use --download to fetch the pinned source')
        request = Request(document_url(row[url_key]), headers={'User-Agent': 'Yanxi-archive-verification/1.0'})
        with urlopen(request, timeout=60) as response:
            payload = response.read()
        if hashlib.sha256(payload).hexdigest() != digest:
            raise ValueError('Source edition changed: ' + row[url_key])
        stored.write_bytes(payload)
    if hashlib.sha256(stored.read_bytes()).hexdigest() != digest:
        raise ValueError('Cached PDF SHA-256 differs: ' + str(stored))
    row[path_key] = str(stored.resolve())


def method_for(topic):
    if topic in {'single-fill', 'multi-fill'}:
        return 'logic-fill'
    if topic in {'idiom-meaning', 'idiom-context'}:
        return 'idiom'
    if topic in {'sentence-ordering', 'sentence-link'}:
        return 'sentence-order'
    if topic.startswith('stats-'):
        return 'data'
    if topic in {'work', 'travel', 'counting', 'probability', 'integer-period', 'geometry', 'sets', 'optimization', 'mixture', 'profit', 'number-series', 'math-equation'}:
        return 'quantity'
    if topic in {'physics', 'earth-space', 'history-culture', 'technology', 'law', 'economics', 'chemistry', 'literature', 'life-science'}:
        return 'knowledge'
    if topic in {'development', 'methodology', 'democracy', 'economic-policy', 'party-history'}:
        return 'politics'
    if topic in {'definition', 'analogy', 'formal-logic', 'ordering-logic', 'truth', 'strengthen', 'weaken'} or topic.startswith('fig-'):
        return 'judgment'
    return 'reading'


def make_question(row, crop):
    preview = row.get('questionPreview') or row.get('preview') or crop['preview']
    label = row['title'] + ' · 第 ' + str(row['questionNo']) + ' 题'
    result = {
        'id': 'original-' + row['id'], 'originalId': row['id'],
        'archivePaperId': row['paperId'], 'archiveNumber': row['questionNo'],
        'archiveYear': row['year'], 'archiveRegion': row['region'],
        'archiveTitle': row['title'], 'archivePage': row['page'],
        'archiveKeyPage': row['keyPage'], 'archivePdfSha256': row['sha256'],
        'archiveAliases': sorted(set(row.get('duplicateIds', []) + row.get('archiveAliases', []))),
        'year': row['year'], 'region': row['region'], 'questionNo': row['questionNo'],
        'topicId': row['topicId'], 'methodId': method_for(row['topicId']),
        'origin': 'past', 'difficulty': '进阶', 'practiceLevel': 'exam',
        'stem': label + '\n' + preview,
        'options': ['A', 'B', 'C', 'D'], 'answer': row['answer'],
        'explanation': '参考答案及原卷解析见下图。' + (row.get('sourceNote') or ''),
        'sourceTitle': label + ' · 原卷题面',
        'sourceUrl': document_url(row['sourceUrl']) + '#page=' + str(row['page']),
        'keyTitle': label + ' · 原卷参考答案与解析',
        'keyUrl': document_url(row.get('keySourceUrl') or row['sourceUrl']) + '#page=' + str(row['keyPage']),
        'originalMedia': {key: crop[key] for key in ['questionImages', 'solutionImages', 'materialImages']},
    }
    if row.get('sourcePageUrl'):
        result['publisherUrl'] = row['sourcePageUrl']
    for key in ('publisher', 'publisherUrl', 'originalQuestionNo'):
        if row.get(key):
            result[key] = row[key]
    if row.get('originalSection'):
        result['originalSection'] = row['originalSection']
    if row.get('optionNote') or row.get('sourceNote'):
        result['optionNote'] = row.get('optionNote') or row['sourceNote']
    material_id = row.get('materialId')
    if not material_id and row.get('materialStartNo'):
        material_id = 'archive-material-' + row['paperId'] + '-' + str(row['materialStartNo'])
    if material_id:
        result.update(materialId=material_id, materialTitle=row.get('materialTitle') or label + '共用材料')
    return result


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--index', type=Path, action='append')
    parser.add_argument('--cache-dir', required=True, type=Path)
    parser.add_argument('--download', action='store_true')
    parser.add_argument('--output-dir', type=Path, default=ROOT / 'docs/exam-media')
    parser.add_argument('--catalog', type=Path, default=ROOT / 'data/archive-originals.js')
    parser.add_argument('--source-index', type=Path, default=ROOT / 'data/archive-source-index.json')
    parser.add_argument('--manifest-dir', type=Path, required=True)
    parser.add_argument('--scale', type=float, default=2.25)
    args = parser.parse_args()
    args.cache_dir.mkdir(parents=True, exist_ok=True)
    args.manifest_dir.mkdir(parents=True, exist_ok=True)
    rows, seen = [], set()
    for index in args.index or [args.source_index]:
        incoming = json.loads(index.read_text())
        for source in incoming:
            if source['id'] in seen:
                continue
            row = dict(source)
            pin_document(row, '', args.cache_dir, args.download)
            if row.get('keySha256') and row['keySha256'] != row['sha256']:
                pin_document(row, 'key', args.cache_dir, args.download)
            seen.add(row['id'])
            rows.append(row)
    prepared = args.manifest_dir / 'prepared.json'
    write_atomic(prepared, json.dumps(rows, ensure_ascii=False))
    manifest = args.manifest_dir / 'rendered.json'
    subprocess.run([sys.executable, str(ROOT / 'scripts/render-archive-bank.py'), '--input', str(prepared),
                    '--output-dir', str(args.output_dir), '--manifest', str(manifest), '--scale', str(args.scale)], check=True)
    crops = {item['id']: item for item in json.loads(manifest.read_text())}
    accepted = [row for row in rows if row['id'] in crops]
    questions = [make_question(row, crops[row['id']]) for row in accepted]
    if not questions:
        raise ValueError('No complete questions rendered; existing published catalog is preserved')
    used = {name for q in questions for names in q['originalMedia'].values() for name in names}
    for file in args.output_dir.glob('*.webp'):
        if file.name not in used:
            file.unlink()
    portable = [{key: value for key, value in row.items() if key not in {'pdf', 'keyPdf', 'questionPreview'}} for row in accepted]
    write_atomic(args.source_index, '[\n' + ',\n'.join(json.dumps(row, ensure_ascii=False, separators=(',', ':')) for row in portable) + '\n]\n')
    content = '// Pinned original exam questions, charts and publisher reference solutions.\n'
    content += '// Rebuild with scripts/publish-archive-bank.py and the companion source index.\n'
    content += 'export const archiveOriginals = [\n' + ',\n'.join(json.dumps(q, ensure_ascii=False, separators=(',', ':')) for q in questions) + '\n];\n'
    write_atomic(args.catalog, content)
    summary = {'questions': len(questions), 'papers': len({row['paperId'] for row in accepted}),
               'regions': dict(Counter(row['region'] for row in accepted)),
               'topics': dict(Counter(row['topicId'] for row in accepted)),
               'images': len(used), 'bytes': sum((args.output_dir / name).stat().st_size for name in used),
               'skipped': len(rows) - len(accepted)}
    write_atomic(args.manifest_dir / 'summary.json', json.dumps(summary, ensure_ascii=False, indent=2))
    print(json.dumps(summary, ensure_ascii=False, indent=2))


if __name__ == '__main__':
    main()
