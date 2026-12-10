(() => {
  const lab = document.querySelector('#poi-lab');
  const status = lab.querySelector('#poi-status');
  const open = lab.querySelector('#poi-open');
  const browse = lab.querySelector('#poi-browse');
  const review = lab.querySelector('#poi-review');
  const confirmation = lab.querySelector('#poi-confirm');
  const summary = lab.querySelector('#poi-summary');
  const close = lab.querySelector('#poi-close');
  const options = [...lab.querySelectorAll('input[name="drink"]')];

  function showMenu() {
    status.textContent = '挑选饮品后，可以改选或直接退出。';
    open.hidden = true;
    browse.hidden = false;
    confirmation.hidden = true;
    close.hidden = false;
    (options.find(option => option.checked) || options[0]).focus();
  }

  function endSession(message) {
    status.textContent = message;
    options.forEach(option => { option.checked = false; });
    review.disabled = true;
    browse.hidden = true;
    confirmation.hidden = true;
    close.hidden = true;
    open.hidden = false;
    open.focus();
  }

  open.addEventListener('click', showMenu);
  browse.addEventListener('change', () => { review.disabled = false; });
  review.addEventListener('click', () => {
    const selected = options.find(option => option.checked);
    if (!selected) return;

    status.textContent = '核对饮品和规格，再确认或返回改选。';
    summary.textContent = selected.value;
    browse.hidden = true;
    confirmation.hidden = false;
    summary.focus();
  });
  lab.querySelector('#poi-back').addEventListener('click', showMenu);
  lab.querySelector('#poi-finish').addEventListener('click', () => {
    endSession(`已完成模拟确认：${summary.textContent}。`);
  });
  close.addEventListener('click', () => endSession('已退出菜单，本次未确认任何饮品。'));
  lab.addEventListener('keydown', event => {
    if (event.key === 'Escape' && !close.hidden) {
      event.preventDefault();
      close.click();
    }
  });

  document.querySelector('#print').addEventListener('click', () => window.print());
  lab.hidden = false;
})();
