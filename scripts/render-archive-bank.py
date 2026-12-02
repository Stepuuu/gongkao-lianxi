#!/usr/bin/env python3
"""Render pinned original exam questions and solutions as lossless WebP crops.

Requires PyMuPDF and Pillow. A separate keyPdf must have keySha256. Input is a JSON array (or an object with `rows`).
Every row must contain id, pdf, sha256, questionNo, page, keyPage and answer
(zero-based). Pages are physical, one-based. Optional materialPage identifies a
shared passage/table. Explicit questionBounds, solutionBounds, materialBounds
are arrays of {page, rect: [x0,y0,x1,y1]} in PDF points, for reviewed exceptions.
The manifest includes rendering coordinates for independent visual review.
Ambiguous rows are omitted and written to <manifest>.skipped.json.
"""
import argparse
from functools import lru_cache
import hashlib
import io
import json
import os
from pathlib import Path
import re
import tempfile
import unicodedata

import pymupdf
from PIL import Image, ImageChops


def normalized(text):
    return unicodedata.normalize('NFKC', text).strip()


class Edition:
    def __init__(self, path, expected):
        self.path = Path(path)
        digest = hashlib.sha256(self.path.read_bytes()).hexdigest()
        if digest != expected:
            raise ValueError('Source SHA-256 differs')
        self.doc = pymupdf.open(path)

    @lru_cache(maxsize=128)
    def lines(self, number):
        if not 1 <= number <= len(self.doc):
            raise ValueError('Physical page out of range')
        page = self.doc[number - 1]
        items = []
        for block in page.get_text('dict')['blocks']:
            for line in block.get('lines', []):
                text = normalized(''.join(s['text'] for s in line['spans']))
                if text:
                    items.append({'text': text, 'rect': pymupdf.Rect(line['bbox'])})
        return sorted(items, key=lambda item: (round(item['rect'].y0, 1), item['rect'].x0))

    def body(self, number):
        page = self.doc[number - 1]
        # Keep the whole printable width. Running page numbers sit below this
        # bottom boundary in the pinned national, Jiangsu and Anhui editions.
        rect = pymupdf.Rect(18, 23, page.rect.width - 18, page.rect.height - 62)
        lines = self.lines(number)
        for item in lines:
            text, box = item['text'], item['rect']
            if box.y0 > page.rect.height * .88 and (re.fullmatch(r'第?\s*\d+\s*页?(?:\s*共\s*\d+\s*页)?', text)):
                rect.y1 = min(rect.y1, box.y0 - 3)
            if box.y0 < 80 and re.search(r'让学习更快乐|让考试更简单|展鸿教育|联创世华|统一客服|www\.|https?://', text):
                rect.y0 = max(rect.y0, box.y1 + 3)
        return rect

    @lru_cache(maxsize=256)
    def anchors(self, number, solution):
        lines = self.lines(number)
        found = []
        for i, item in enumerate(lines):
            text, box = item['text'], item['rect']
            # Question numbers sit in the left text margin, not in chart cells.
            if box.x0 > self.doc[number - 1].rect.width * .25:
                continue
            match = re.match(r'^(\d{1,3})\s*[.、]\s*(.*)', text)
            candidate = text
            if not match and re.fullmatch(r'\d{1,3}', text) and i + 1 < len(lines):
                nxt = lines[i + 1]
                if nxt['rect'].y0 - box.y1 < 30 and re.match(r'^[.、]', nxt['text']):
                    candidate = text + nxt['text']
                    match = re.match(r'^(\d{1,3})\s*[.、]\s*(.*)', candidate)
            if not match or not 1 <= int(match[1]) <= 160:
                continue
            tail = match[2]
            is_solution = bool(re.search(r'【\s*(?:参考)?答案\s*】', tail))
            # Some PDFs put just the number and period in a separate text span.
            # The next span is on the same line and contains the stem.
            if not tail:
                near = [x['text'] for x in lines[i + 1:i + 4]
                        if abs(x['rect'].y0 - box.y0) < 2]
                tail = ''.join(near)
                is_solution = bool(re.search(r'【\s*(?:参考)?答案\s*】', tail))
            if is_solution != solution:
                continue
            if solution:
                answer = re.search(r'【\s*(?:参考)?答案\s*】\s*([ABCD])', candidate + tail)
                if not answer:
                    continue
            found.append({'no': int(match[1]), 'page': number, 'y': box.y0,
                          'answer': answer[1] if solution else None})
        return found

    def locate(self, page, no, solution):
        matches = [a for a in self.anchors(page, solution) if a['no'] == no]
        if len(matches) != 1:
            raise ValueError(('Solution' if solution else 'Question') + ' anchor is ambiguous/missing')
        return matches[0]

    def boundaries(self, page, top, solution, after_no=0):
        stops = [a['y'] for a in self.anchors(page, solution) if a['y'] > top + 2 and a['no'] > after_no]
        if not solution:
            # Stop before a new passage, statistical group or part heading,
            # including a solution section printed below the final question.
            stops.extend(a['y'] for a in self.anchors(page, True) if a['y'] > top + 2)
            for line in self.lines(page):
                t, r = line['text'], line['rect']
                if r.y0 <= top + 2:
                    continue
                if re.match(r'^(?:第[一二三四五六七八九十]+部分|[一二三四五六七八九十]+[、. ]|[（(][一二三四五六七八九十]+[）)])', t):
                    stops.append(r.y0)
                elif re.match(r'^(?:根据|阅读|以下列|请根据).*?(?:资料|材料|短文).*?(?:回答|完成|作答)', t):
                    stops.append(r.y0)
        return min(stops) if stops else None

    def interval(self, start, solution, max_pages=5):
        slices = []
        for page in range(start['page'], min(len(self.doc), start['page'] + max_pages - 1) + 1):
            body = self.body(page)
            top = start['y'] if page == start['page'] else body.y0
            end = self.boundaries(page, top - .1 if page != start['page'] else top, solution, start.get('no', 0))
            # A next question at the very top terminates without a blank crop.
            if page != start['page']:
                anchors = [a for a in self.anchors(page, solution) if a['no'] > start.get('no', 0)]
                if anchors and anchors[0]['y'] <= body.y0 + 2:
                    return slices
            bottom = min(body.y1, end - 2) if end is not None else body.y1
            if bottom > top + 3:
                slices.append({'page': page, 'rect': [body.x0, max(body.y0, top - 2), body.x1, bottom]})
            if end is not None:
                return slices
        raise ValueError('No safe endpoint within page limit; supply reviewed bounds')

    def explicit(self, bounds):
        if not isinstance(bounds, list) or not bounds:
            raise ValueError('Empty explicit crop bounds')
        for entry in bounds:
            page = entry['page']
            if 'rect' not in entry:
                entry['rect'] = [entry[k] for k in ('x0', 'y0', 'x1', 'y1')]
            rect = pymupdf.Rect(entry['rect'])
            if not 1 <= page <= len(self.doc) or rect.is_empty or not self.doc[page - 1].rect.contains(rect):
                raise ValueError('Explicit crop falls outside the source page')
        return bounds

    def material(self, page, no):
        for current in range(page, max(0, page - 2), -1):
            lines = self.lines(current)
            for item in lines:
                t = item['text']
                m = re.search(r'(?:回答|完成|作答|解答)第?(\d+)\s*[~～至—–－-]\s*(\d+)\s*[题小]', t)
                if m and int(m[1]) <= no <= int(m[2]):
                    # A preceding standalone group marker belongs to the material.
                    y = item['rect'].y0
                    prior = [x for x in lines if x['rect'].y1 <= y and y - x['rect'].y1 < 30]
                    if prior and re.fullmatch(r'[（(]?[一二三四五六七八九十]+[）)]?', prior[-1]['text']):
                        y = prior[-1]['rect'].y0
                    return self.interval({'page': current, 'y': y, 'no': int(m[1]) - 1}, False, 4)
        raise ValueError('Cannot identify shared-material range; supply materialBounds')

    def text_in(self, bounds):
        return '\n'.join(self.doc[s['page'] - 1].get_text(clip=pymupdf.Rect(s['rect']), sort=True) for s in bounds)


def atomic_json(path, data):
    path.parent.mkdir(parents=True, exist_ok=True)
    with tempfile.NamedTemporaryFile('w', encoding='utf8', dir=path.parent, delete=False) as stream:
        json.dump(data, stream, ensure_ascii=False, indent=2)
        stream.write('\n')
        temp = stream.name
    os.replace(temp, path)


def render(edition, bounds, directory, prefix, scale):
    files = []
    for index, item in enumerate(bounds, 1):
        pix = edition.doc[item['page'] - 1].get_pixmap(matrix=pymupdf.Matrix(scale, scale), clip=pymupdf.Rect(item['rect']), alpha=False)
        name = prefix + str(index) + '.webp'
        image = Image.open(io.BytesIO(pix.tobytes('png'))).convert('RGB')
        # Page-boundary continuations can contain no ink at all. Retain every
        # source pixel of nonblank pieces, but omit blank continuation images.
        ink = ImageChops.difference(image, Image.new('RGB', image.size, 'white'))
        if ink.getbbox() is None:
            continue
        with tempfile.NamedTemporaryFile(dir=directory, suffix='.webp', delete=False) as stream:
            image.save(stream, format='WEBP', lossless=True, method=4)
            temp = stream.name
        os.replace(temp, directory / name)
        files.append(name)
    if not files:
        raise ValueError('All crop pieces are blank')
    return files


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--input', type=Path, required=True)
    parser.add_argument('--output-dir', type=Path, required=True)
    parser.add_argument('--manifest', type=Path, required=True)
    parser.add_argument('--scale', type=float, default=2.25)
    args = parser.parse_args()
    if not .5 <= args.scale <= 5:
        parser.error('Scale must lie between .5 and 5')
    payload = json.loads(args.input.read_text())
    rows = payload if isinstance(payload, list) else payload['rows']
    args.output_dir.mkdir(parents=True, exist_ok=True)
    editions, results, skipped, ids = {}, [], [], set()
    for row in rows:
        try:
            key = row['id']
            if not re.fullmatch(r'[a-zA-Z0-9_-]+', key) or key in ids:
                raise ValueError('Invalid or repeated ID')
            ids.add(key)
            edition_key = (str(row['pdf']), row['sha256'])
            if edition_key not in editions:
                editions[edition_key] = Edition(*edition_key)
            ed = editions[edition_key]
            if row.get('keyPdf'):
                key_edition = (str(row['keyPdf']), row['keySha256'])
                if key_edition not in editions:
                    editions[key_edition] = Edition(*key_edition)
                ked = editions[key_edition]
            else:
                ked = ed
            number = int(row['questionNo'])
            start = ed.locate(int(row['page']), number, False) if not row.get('questionBounds') else None
            answer = ked.locate(int(row['keyPage']), number, True) if not row.get('solutionBounds') else None
            if not isinstance(row['answer'], int) or row['answer'] not in range(4) or (answer is not None and answer['answer'] != 'ABCD'[row['answer']]):
                raise ValueError('Printed answer does not match indexed answer')
            q = ed.explicit(row['questionBounds']) if row.get('questionBounds') else ed.interval(start, False)
            a = ked.explicit(row['solutionBounds']) if row.get('solutionBounds') else ked.interval(answer, True)
            material = ed.explicit(row['materialBounds']) if row.get('materialBounds') else ed.material(row['materialPage'], number) if row.get('materialPage') else []
            qtext, atext = ed.text_in(q), ked.text_in(a)
            solution_text = normalized(atext)
            headers = re.findall(r'【\s*(?:(?:参考|正确))?答案\s*】\s*([ABCD])', solution_text)
            if len(headers) > 1:
                raise ValueError('Solution crop includes another question answer')
            if answer is None:
                if headers:
                    letter = headers[0]
                else:
                    header = re.search(r'正确答案\s*[:：]\s*([ABCD])', solution_text)
                    if not header and '【解析】' in solution_text:
                        header = re.search(r'(?m)^\s*' + str(row.get('localQuestionNo', number)) + r'\s*[.、]\s*([ABCD])\s*(?:[。.]|$)', solution_text)
                    letter = header[1] if header else None
                if letter != 'ABCD'[row['answer']]:
                    raise ValueError('Explicit solution crop lacks the indexed answer')
            if not qtext.strip() and not (row.get('questionBounds') and (row.get('scannedQuestion') is True or row.get('reviewedQuestionBounds') is True)):
                raise ValueError('Scanned question requires explicitly reviewed crop bounds')
            choices = set(re.findall(r'(?<![A-Za-z])([ABCD])\s*[.、．]', normalized(qtext)))
            if choices != set('ABCD') and not row.get('questionBounds'):
                raise ValueError('Question crop lacks four readable option labels; supply reviewed bounds')
            if re.search(r'【\s*(?:参考)?答案\s*】|正确答案\s*[:：]|故本题选[ABCD]', qtext):
                raise ValueError('Solution text leaked into question crop')
            compact = re.sub(r'\s+', '', normalized(atext))
            substantive = re.sub(r'^(?:\d+[.、]?【(?:参考)?答案】|正确答案[:：]|\d+[.、])[ABCD][。.]?', '', compact)
            if not (re.search(r'解析|故本题|故选|因此|所以|正确|错误|排除|第一空|第二空|=', substantive) or len(substantive) >= 35) or re.search(r'【解析】缺(?:$|[。\n])', compact):
                raise ValueError('No substantive solution detected')
            audit = {'question': q, 'solution': a, 'material': material}
            preview = re.sub(r'\s+', ' ', normalized(qtext or row.get('questionPreview', '')))[:120]
            result = {'id': key, 'questionImages': render(ed, q, args.output_dir, key + '-q', args.scale),
                      'solutionImages': render(ked, a, args.output_dir, key + '-a', args.scale),
                      'materialImages': [], 'preview': preview, 'cropBounds': audit}
            if material:
                material_key = hashlib.sha256((row['sha256'] + json.dumps(material, sort_keys=True)).encode()).hexdigest()[:20]
                result['materialImages'] = render(ed, material, args.output_dir, 'material-' + material_key + '-', args.scale)
            results.append(result)
        except (ValueError, KeyError, TypeError, IndexError, OSError) as error:
            skipped.append({'id': row.get('id'), 'reason': str(error)})
    atomic_json(args.manifest, results)
    atomic_json(Path(str(args.manifest) + '.skipped.json'), skipped)
    for ed in editions.values():
        ed.doc.close()
    print(f'Rendered {len(results)} questions; skipped {len(skipped)}. Manifest: {args.manifest}')


if __name__ == '__main__':
    main()
