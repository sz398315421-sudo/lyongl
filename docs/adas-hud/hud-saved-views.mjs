import {hudPreferences} from './hud-storage.mjs';

const storageKey = 'camera-presets-v1';
const title = id => `新增角度 ${id}`;

export function bindSavedViews(settings, fields, apply) {
  const list = document.getElementById('hud-saved-views');
  const status = document.getElementById('hud-view-status');
  let sceneView = 'low';
  let entries = [];
  let selectedId;

  function showError() {
    status.textContent = '无法读写本地视角，请检查浏览器存储权限和可用空间。';
    status.hidden = false;
  }
  function read() {
    const rows = JSON.parse(hudPreferences.getItem(storageKey) ?? '[]');
    return rows.filter(row => Number.isSafeInteger(row?.id) && row.id > 0 && typeof row.follow === 'boolean' &&
      (row.view ? fields.every(([key, , min, max]) => Number.isFinite(row.view[key]) &&
        row.view[key] >= min && row.view[key] <= max) : ['low', 'high'].includes(row.sceneView)));
  }
  function matches(row) {
    if (row.follow !== settings.follow) return false;
    return settings.customCamera
      ? !!row.view && fields.every(([key]) => row.view[key] === settings.view[key])
      : row.sceneView === sceneView;
  }
  function sync() {
    const selected = entries.find(({row}) => row.id === selectedId && matches(row))
      ?? entries.find(({row}) => matches(row));
    entries.forEach(entry => entry.button.setAttribute('aria-pressed', String(entry === selected)));
  }
  function render(rows) {
    list.replaceChildren();
    entries = rows.map(row => {
      const group = document.createElement('div');
      group.className = 'scene-motion-buttons hud-setting-actions';
      const button = document.createElement('button');
      const remove = document.createElement('button');
      button.type = remove.type = 'button';
      button.textContent = title(row.id);
      button.title = (row.view ? fields.map(([key, label, , , , unit]) => label + ' ' + row.view[key] + unit).join(' · ')
        : row.sceneView === 'high' ? '高位' : '低位') + (row.follow ? ' · 固定跟随本车' : '');
      button.addEventListener('click', () => {
        selectedId = row.id;
        apply(row);
      });
      remove.textContent = '×';
      remove.title = '删除' + title(row.id);
      remove.setAttribute('aria-label', remove.title);
      remove.addEventListener('click', () => {
        if (window.confirm('确定删除「' + title(row.id) + '」吗？')) update(rows => rows.filter(item => item.id !== row.id));
      });
      group.append(button, remove);
      list.append(group);
      return {row, button};
    });
    sync();
  }
  function update(edit) {
    try {
      const rows = edit(read());
      hudPreferences.setItem(storageKey, JSON.stringify(rows));
      status.hidden = true;
      render(rows);
    } catch { showError(); }
  }
  document.getElementById('hud-save-view').addEventListener('click', () => {
    update(rows => {
      const id = rows.reduce((max, row) => Math.max(max, row.id), 0) + 1;
      selectedId = id;
      const camera = settings.customCamera ? {view: {...settings.view}} : {sceneView};
      return [...rows, {id, follow: settings.follow, ...camera}];
    });
  });
  function reload() {
    try { render(read()); } catch { showError(); }
  }
  reload();
  window.addEventListener('storage', event => {
    if (event.key === 'hud:' + storageKey || event.key === null) reload();
  });
  return {sync, sceneChanged(value) {
    const next = value === 'high' ? 'high' : 'low';
    if (sceneView === next) return;
    sceneView = next;
    sync();
  }};
}
