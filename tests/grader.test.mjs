import test from "node:test";
import assert from "node:assert/strict";
import { essays } from "../data/shenlun.js";
import { essays as documentExercises } from "../data/extension/document.js";
import { countWords, gradeEssay } from "../lib/grader.js";

const first = essays[0];
const point = (index, answer) => gradeEssay(first, answer).points[index];

test("counts visible characters, punctuation, mixed digits and supplementary Unicode once", () => {
  assert.equal(countWords(" \t甲\n𠮷，１２\u200b "), 5);
  assert.equal(countWords(null), 0);
});

test("all five task types have original exercises, cited material anchors, and in-range reference answers", () => {
  assert.ok(essays.length >= 10);
  assert.equal(new Set(essays.map(e => e.id)).size, essays.length);
  const types = [...new Set(essays.map(e => e.type))];
  assert.equal(types.length, 5);
  for (const type of types) assert.ok(essays.filter(e => e.type === type).length >= 2);
  for (const task of essays) {
    const grade = gradeEssay(task, task.reference);
    assert.ok(grade.wordCount >= task.minWords && grade.wordCount <= task.maxWords, task.id);
    assert.equal(grade.score, task.maxScore, task.id);
    assert.equal(grade.copied, false, task.id);
    assert.equal(grade.points.reduce((s, p) => s + p.earned, 0), grade.score);
    for (const p of grade.points.slice(0, -1)) {
      assert.ok(task.reference.includes(p.evidence));
      assert.match(p.source, /^材料[1-3]：/);
    }
  }
});

test("empty, generic, lists of keywords, and repeated unrelated language earn zero", () => {
  for (const text of ["", "  ", "？？？？", "应努力抓好工作，提高工作能力。".repeat(40),
    "居民意见、公开、办理。", "居民意见，公开，办理。居民意见，公开，办理。"]) {
    assert.equal(gradeEssay(first, text).score, 0, text);
  }
});

test("partial vs full coverage gives locatable evidence and a targeted rewrite", () => {
  const bare = point(3, "我想谈谈居民意见。");
  const partial = point(3, "社区应当公开居民意见。");
  const full = point(3, "应向居民公开意见办理进度。");
  assert.equal(bare.earned, 0);
  assert.equal(partial.earned, 2);
  assert.equal(full.earned, 4);
  assert.equal(full.evidence, "应向居民公开意见办理进度。");
  assert.match(partial.feedback, /收集意见/);
});

test("negation of the action, rejected clauses and postposed actions earn no credit", () => {
  for (const text of ["社区不应公开居民意见的办理进度。", "社区不应将居民意见和办理进度公开。",
    "社区应废止公示居民意见办理进度的做法。", "公开意见办理进度是错误的。", "应该公开居民意见的办理进度吗？"]) {
    assert.equal(point(3, text).earned, 0, text);
  }
  const deniedFood = point(0, "食堂拒绝提供软烂菜和小份饭，工作人员拒绝根据居民反馈调整菜品。");
  assert.equal(deniedFood.earned, 0);
  assert.match(deniedFood.feedback, /否定/);
  const alternative = point(0, "社区逐户询问老人喜欢吃什么，让老人尝菜后再改菜单，饭菜煮软，另备半份。");
  assert.equal(alternative.earned, alternative.max);
  assert.equal(point(3, "不应泄露个人信息，但应公开居民意见的办理进度。").earned, 4);
});

test("bulk material copying receives specific feedback; isolated terms are safe", () => {
  for (const task of essays) {
    const grade = gradeEssay(task, task.materials.join("\n"));
    assert.equal(grade.copied, true);
    assert.ok(grade.score <= 0.75 * task.maxScore);
    assert.match(grade.suggestions[0], /材料/);
  }
});

test("wrong date does not earn full closure credit and the letter formatting is checked", () => {
  const task = essays.find(e => e.id === "sl-07");
  const bad = gradeEssay(task, task.reference.replace("6月10日", "6月11日").replaceAll("\n", ""));
  assert.ok(bad.points[0].earned < bad.points[0].max);
  assert.ok(bad.points.at(-1).earned < bad.points.at(-1).max);
});

test("word-limit feedback starts exactly one character beyond the limit", () => {
  const base = "应向居民公开意见办理进度。";
  const fit = base + "甲".repeat(first.maxWords - countWords(base));
  assert.ok(!gradeEssay(first, fit).suggestions.join("").includes("超出"));
  assert.match(gradeEssay(first, fit + "甲").suggestions.join(""), /超出1字/);
  const essay = essays.find(e => e.type === "文章写作");
  assert.match(gradeEssay(essay, "题").suggestions.join(""), /还差599字/);
});

test("the closure timetable binds each date to its status", () => {
  const task = essays.find(e => e.id === "sl-07");
  for (const [fact, change] of [
    ["6月10日恢复开放", "6月10日仍闭馆"],
    ["6月10日恢复开放", "6月10日暂不恢复开放"],
    ["6月10日恢复开放", "7月10日恢复开放"],
    ["6月3日至9日闭馆", "6月3日至9日正常开放"]
  ]) {
    const grade = gradeEssay(task, task.reference.replace(fact, change));
    assert.ok(grade.score < grade.maxScore, change);
    assert.ok(grade.points[0].earned < grade.points[0].max, change);
    assert.match(grade.points[0].feedback, /6月10日恢复开放/);
  }
  for (const correct of ["6月10日起恢复开放", "六月十日重新开馆", "10日复开"]) {
    const grade = gradeEssay(task, task.reference.replace("6月10日恢复开放", correct));
    assert.equal(grade.points[0].earned, grade.points[0].max, correct);
  }
});

test("each written exercise uses its own genre in feedback for a missing title", () => {
  const written = [...essays.filter(e => e.id === "sl-07"), ...documentExercises.filter(e => e.form.issuer)];
  assert.equal(written.length, 4);
  for (const task of written) {
    const [title, ...body] = task.reference.split("\n");
    const grade = gradeEssay(task, body.join("\n"));
    assert.ok(grade.points.at(-1).earned < grade.points.at(-1).max, task.id);
    assert.ok(grade.points.at(-1).feedback.includes(title), task.id);
    assert.ok(grade.suggestions.some(tip => tip.includes(title)), task.id);
  }
});
