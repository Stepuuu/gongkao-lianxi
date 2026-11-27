import { getFocus } from '../lib/planner.js';
import { esc, getWeaknesses, main, methods, persist, state, titleOf } from './core.js';

function savedLabel() {
  const focus = getFocus(state);
  if (!focus.length) return '未设置重点';
  const label = Object.hasOwn(state, 'focusMethods') ? '自选' : '默认';
  return label + ' · ' + focus.map(titleOf).join('、');
}

export function focusPanel() {
  const focus = getFocus(state);
  const stats = new Map(getWeaknesses(state, methods).map((row) => [row.methodId, row]));
  const options = methods
    .map((method) => {
      const row = stats.get(method.id);
      const summary = row.attempts
        ? '近 ' + row.recentAttempts + ' 次中错 ' + row.recentWrong + ' 次'
        : '尚未作答';
      return (
        '<label><input type="checkbox" value="' +
        esc(method.id) +
        '"' +
        (focus.includes(method.id) ? ' checked' : focus.length === 3 ? ' disabled' : '') +
        '> ' +
        esc(method.title) +
        ' <small class="sub">' +
        summary +
        '</small></label>'
      );
    })
    .join('');
  return (
    '<details class="panel compact" id="focus-panel"><summary>每日练习重点　<small class="sub" data-focus-label>' +
    esc(savedLabel()) +
    '</small></summary><p class="sub" id="focus-hint">最多选三项，全部取消可关闭重点练习。保存后从下次生成的每日计划生效。</p>' +
    '<div class="twocol previous" role="group" aria-label="选择每日练习重点" aria-describedby="focus-hint">' +
    options +
    '</div>' +
    '<div class="actions"><button type="button" class="outline" data-focus-save>保存重点</button>' +
    '<span class="sub" data-focus-status role="status"></span></div></details>'
  );
}

export function bindFocus() {
  const panel = main.querySelector('#focus-panel');
  const boxes = [...panel.querySelectorAll('input[type="checkbox"]')];
  const status = panel.querySelector('[data-focus-status]');
  const checked = () => boxes.filter((box) => box.checked);
  function update() {
    const count = checked().length;
    for (const box of boxes) box.disabled = count >= 3 && !box.checked;
    status.textContent = '已选 ' + count + ' / 3 项';
  }
  update();
  for (const box of boxes) box.addEventListener('change', update);
  panel.querySelector('[data-focus-save]').addEventListener('click', () => {
    state.focusMethods = checked().map((box) => box.value);
    state.focusMethods = getFocus(state);
    const saved = persist();
    panel.querySelector('[data-focus-label]').textContent = savedLabel();
    status.textContent = saved ? '已保存。下次生成每日计划时生效。' : '已在本页应用，本机保存失败。';
  });
}
