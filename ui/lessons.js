import { teacherNotes } from '../data/teachers.js';
import { esc, link, uri, sourceList } from './core.js';

export function notesFor(methodId) {
  return teacherNotes.filter((note) => note.methodIds.includes(methodId));
}
export function teachingGuide(methodId) {
  const notes = notesFor(methodId);
  if (!notes.length) return '';
  return (
    '<section class="panel"><h2>跟老师学一招</h2>' +
    notes
      .map(
        (note) =>
          '<article class="point"><span class="eyebrow">' +
          esc(note.name) +
          '</span><h3>' +
          esc(note.topic) +
          '</h3><p>' +
          esc(note.approach) +
          '</p>' +
          '<details class="previous"><summary>用一道小例子理解</summary><p class="prose">' +
          esc(note.exercise) +
          '</p></details>' +
          sourceList([note.source]) +
          '</article>',
      )
      .join('') +
    '</section>'
  );
}
