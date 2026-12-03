(() => {
  function navigation(active, prefix = '') {
    const item = (id, href, label) => `<a href="${prefix}${href}"${active===id?' aria-current="page"':''}>${label}</a>`;
    return `<nav class="module-menu" aria-label="主菜单">${item('components','index.html','Component Library')}${item('icons','icons/index.html','HMI-icon')}</nav>`;
  }
  function themeButton(attributes = '') {
    return `<button type="button" class="ib press tgl" id="theme" aria-label="切换日间／夜间主题" ${attributes}><svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true"><circle cx="8" cy="8" r="6.5" fill="none" stroke="currentColor" stroke-width="1.5"/><path d="M8 1.5a6.5 6.5 0 0 1 0 13Z" fill="currentColor"/></svg></button>`;
  }
  window.DashnoteShell = {navigation,themeButton};
})();
