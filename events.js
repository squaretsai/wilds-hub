(() => {
  'use strict';
  const rows = [...document.querySelectorAll('[data-event-row]')];
  const search = document.getElementById('eventSearch');
  const difficulty = document.getElementById('eventDifficulty');
  const unfinished = document.getElementById('unfinishedOnly');
  const buttons = [...document.querySelectorAll('[data-filter]')];
  const storageKey = 'wilds-hub:event-rewards:v1';
  let active = 'all';
  let completed = new Set();
  const normalize = value => value.normalize('NFKC').toLocaleLowerCase().replace(/\s+/g, ' ').trim();
  try {
    const saved = JSON.parse(localStorage.getItem(storageKey) || '[]');
    if (Array.isArray(saved)) completed = new Set(saved.filter(value => typeof value === 'string'));
  } catch { /* Keep the checklist usable when browser storage is unavailable. */ }
  const items = rows.map(row => ({ row, key: row.dataset.key, checkbox: row.querySelector('[data-complete]'), text: normalize(row.textContent), tags: row.dataset.tags.split(' '), stars: row.querySelector('.stars').textContent }));
  function update() {
    const words = normalize(search.value).split(' ').filter(Boolean);
    let shown = 0;
    let done = 0;
    for (const item of items) {
      const checked = completed.has(item.key);
      item.checkbox.checked = checked;
      item.row.classList.toggle('is-complete', checked);
      if (checked) done++;
      const visible = (active === 'all' || item.tags.includes(active)) &&
        (difficulty.value === 'all' || item.stars === difficulty.value) &&
        (!unfinished.checked || !checked) && words.every(word => item.text.includes(word));
      item.row.hidden = !visible;
      if (visible) shown++;
    }
    document.getElementById('resultCount').textContent = `顯示 ${shown} / ${items.length} 筆報酬紀錄`;
    document.getElementById('collectionProgress').textContent = `已完成 ${done} / ${items.length} 筆 · 紀錄保存在此瀏覽器`;
    document.getElementById('emptyState').hidden = shown > 0;
    document.querySelector('.events-table-wrap').hidden = shown === 0;
    for (const button of buttons) {
      const selected = button.dataset.filter === active;
      button.classList.toggle('active', selected);
      button.setAttribute('aria-pressed', String(selected));
    }
  }
  for (const item of items) item.checkbox.addEventListener('change', () => {
    if (item.checkbox.checked) completed.add(item.key); else completed.delete(item.key);
    try { localStorage.setItem(storageKey, JSON.stringify([...completed])); }
    catch { document.getElementById('storageNote').textContent = '瀏覽器目前無法儲存紀錄；勾選只在本次開啟頁面期間有效。'; }
    update();
  });
  search.addEventListener('input', update);
  difficulty.addEventListener('change', update);
  unfinished.addEventListener('change', update);
  buttons.forEach(button => button.addEventListener('click', () => { active = button.dataset.filter; update(); }));
  document.getElementById('clearFilters').addEventListener('click', () => {
    search.value = ''; difficulty.value = 'all'; unfinished.checked = false; active = 'all'; update();
  });
  update();
})();
