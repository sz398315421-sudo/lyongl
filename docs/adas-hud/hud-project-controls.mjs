import {downloadFile} from '../adas/export-files.js';
import {loadArrivalSvg} from './arrival-svg.mjs?v=2';
import {collectHudProject, hudProjectPage, hudProjectPages, maxHudProjectBytes, parseHudProject, restoreHudProject} from './hud-project.mjs?v=2';
import {clearHudPreviewSnapshot, hudPreferences} from './hud-storage.mjs';

const importedNotice = 'hud:project-imported';

export function createHudProjectControls({getCurrentSettings} = {}) {
  const panel = document.createElement('section');
  panel.className = 'hud-project-controls';
  panel.setAttribute('aria-labelledby', 'hud-project-title');
  panel.innerHTML = `
    <h2 id="hud-project-title">项目 JSON</h2>
    <div class="hud-project-actions">
      <button type="button" id="hud-project-export" aria-label="导出项目 JSON">导出</button>
      <button type="button" id="hud-project-import" aria-label="导入项目 JSON">导入</button>
    </div>
    <input type="file" id="hud-project-file" accept=".json,application/json" hidden>
    <p class="hud-project-status" role="status"></p>`;
  const input = panel.querySelector('input');
  const exportButton = panel.querySelector('#hud-project-export');
  const importButton = panel.querySelector('#hud-project-import');
  const status = panel.querySelector('.hud-project-status');
  try {
    if (sessionStorage.getItem(importedNotice)) {
      sessionStorage.removeItem(importedNotice);
      status.textContent = '项目已恢复。';
    }
  } catch {}

  exportButton.addEventListener('click', async () => {
    exportButton.disabled = importButton.disabled = true;
    try {
      const currentSettings = await getCurrentSettings?.();
      const project = collectHudProject(hudPreferences, hudProjectPage(location.pathname, location.search), currentSettings);
      const file = new Blob([JSON.stringify(project, null, 2)], {type: 'application/json'});
      if (file.size > maxHudProjectBytes) throw Error('项目文件超过 2 MB。');
      downloadFile(file, 'ar-hud-project.json');
      status.textContent = '已导出项目。';
    } catch (error) {
      status.textContent = error instanceof DOMException ? '浏览器无法读取项目设置。' : error.message;
    } finally {
      exportButton.disabled = importButton.disabled = false;
    }
  });
  importButton.addEventListener('click', () => input.click());
  input.addEventListener('change', async () => {
    const [file] = input.files;
    input.value = '';
    if (!file || importButton.disabled) return;
    exportButton.disabled = importButton.disabled = true;
    status.textContent = '正在导入项目…';
    try {
      if (file.size > maxHudProjectBytes) throw Error('项目文件最大支持 2 MB。');
      const project = parseHudProject(await file.text(), () => collectHudProject(hudPreferences, 'arrival').settings);
      const svg = project.settings['arrival-icon-svg-v1'];
      if (svg) await loadArrivalSvg(svg.source);
      restoreHudProject(hudPreferences, project);
      document.documentElement.dataset.hudProjectImporting = 'true';
      clearHudPreviewSnapshot();
      try { sessionStorage.setItem(importedNotice, '1'); } catch {}
      const destination = new URL(hudProjectPages[project.page], location.href);
      if (destination.href === location.href) location.reload();
      else location.assign(destination);
    } catch (error) {
      status.textContent = error instanceof DOMException ? '无法读取项目或写入浏览器设置。' : error.message;
      exportButton.disabled = importButton.disabled = false;
    }
  });
  return panel;
}
