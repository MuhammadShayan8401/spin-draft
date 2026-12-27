/* User flow: the things that join the screens together. Loaded after the screens' own scripts. */

/* 1. Picking: the first open spot is chosen for you; tap another spot on the pitch to change it */
{
  const draw = render;
  render = function () {
    draw();
    if (!$('#pick').hidden && S.sel == null) {
      const p = S.players[who()], i = p.squad.findIndex((v, j) => !v && (!S.posOn || p.slots[j] == S.cur.pos));
      if (i >= 0) { S.sel = i; draw(); }
    }
  };
}

/* 2. Vs computer: show which seat the computer takes */
function markComputerSeat() {
  const rows = [...document.querySelectorAll('#names .nf input')];
  rows.forEach((input, i) => {
    const cpu = $('#aiOn').checked && i == rows.length - 1;
    input.disabled = cpu;
    input.placeholder = cpu ? 'Computer' : `Player ${i + 1}`;
    if (cpu) input.value = '';
  });
}
/* against the computer there is one place to play, so no tab bar, and the mode extras stay out of the way */
{ const pickOld = pickMode; pickMode = function (m) { pickOld(m); markComputerSeat();
  document.querySelector('.homeTabs').hidden = m == 'ai'; $('#openBudget').hidden = $('#openChallenge').hidden = m == 'ai'; }; }
$('#np').addEventListener('change', markComputerSeat);

/* 3. The phone's back button goes back one screen instead of leaving the app */
const BACK = { budgetPage: '#bpBack', challengePage: '#cpBack', labPage: '#labBack', presets: '#pBack', game: '#gameBack', toss: '#tossBack', resultPage: '#rsHome' };
let pushed = false, dropping = false;
const screenNow = () => SCREENS.find(x => !$('#' + x).hidden);
function syncHistory() {
  const away = !['setup', undefined].includes(screenNow());
  if (away && !pushed) { history.pushState({ sd: 1 }, ''); pushed = true; }
  else if (!away && pushed) { pushed = false; dropping = true; history.back(); }
}
addEventListener('popstate', () => {
  if (dropping) { dropping = false; return; }
  pushed = false;
  const button = $(BACK[screenNow()] || '#none');
  if (button && !button.hidden) button.click();
  else if (screenNow() != 'setup') toast('Use the Leave button to exit.');
  syncHistory();
});
new MutationObserver(syncHistory).observe(document.querySelector('main'), { subtree: true, attributes: true, attributeFilter: ['hidden'] });
