function documentUrl(value) {
  try {
    const url = new URL(value);
    url.hash = '';
    return url.href;
  } catch {
    return '';
  }
}

function questionPage(question) {
  if (Number.isInteger(question.archivePage)) return question.archivePage;
  try {
    return Number(new URL(question.sourceUrl).hash.match(/^#page=(\d+)$/)?.[1]) || null;
  } catch {
    return null;
  }
}

export function originalPaperGroups(questions) {
  const papers = new Map();
  for (const question of questions) {
    if (!question.originalMedia || !question.archivePaperId) continue;
    if (!papers.has(question.archivePaperId)) {
      papers.set(question.archivePaperId, {
        paperId: question.archivePaperId,
        title: question.archiveTitle,
        region: question.archiveRegion,
        year: question.archiveYear,
        items: [],
      });
    }
    papers.get(question.archivePaperId).items.push(question);
  }
  return papers;
}

// A matching province and year cannot identify a PDF edition. Only questions
// from the linked source document are eligible, and a collection's page range
// also constrains the match so A/B/C papers in one book stay distinct.
export function originalsForDownload(paper, groups) {
  if (paper.subject !== 'xingce') return [];
  const source = documentUrl(paper.url);
  if (!source) return [];
  const first = Number(new URL(paper.url).hash.match(/^#page=(\d+)$/)?.[1]) || null;
  const range = paper.note?.match(/第\s*(\d+)\s*[—–－-]\s*(\d+)\s*页/);
  const last = first && range && Number(range[1]) === first ? Number(range[2]) : null;
  const matches = [];
  for (const group of groups.values()) {
    const items = group.items.filter((q) => {
      if (documentUrl(q.sourceUrl) !== source) return false;
      if (!first) return true;
      const page = questionPage(q);
      return last && page !== null && page >= first && page <= last;
    });
    if (items.length) matches.push({ ...group, items });
  }
  return matches.sort((a, b) => b.year - a.year || a.title.localeCompare(b.title, 'zh'));
}
