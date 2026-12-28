/* Menu, information pages and first-load placeholder. Loaded after the screens. */
const CONTACT = '<a href="https://github.com/MuhammadShayan8401" target="_blank" rel="noopener">github.com/MuhammadShayan8401</a>';
const UPDATED = '28 December 2026';

const PAGES = {
  how: ['How to play', `
    <ol><li><b>Spin</b> to get a club or country.</li><li><b>Pick</b> one of its players. He goes to his position; tap another spot to move him.</li>
    <li><b>Fill your XI.</b> The best rating wins, and online rooms also vote.</li></ol>
    <p><b>Budget:</b> each player costs 3 to 25. <b>Challenge:</b> spin a rule for every pick. <b>Vs computer:</b> play alone against eight levels.</p>
    <p>A pick scores its value in full in the main position, 80% in a second position and 50% elsewhere.</p>`],
  about: ['About', `
    <p>Spin Draft XI is a football drafting game made by Muhammad Shayan Ahmed. Play on one device, against the computer, or online with friends.</p>
    <p>The computer opponent runs entirely on your device, so it also works offline once the game has been opened online.</p>
    <h3>Credits</h3><p>Player information from Wikipedia (CC BY-SA) and Wikidata (CC0). Some ratings and positions from a third-party EA FC 26 player list. Flags from flag-icons (MIT).</p>
    <p>This game is not affiliated with or endorsed by any club, league, federation, FIFA, UEFA or EA. Club names and badges belong to their owners.</p>
    <p>Contact: ${CONTACT}</p>`],
  terms: ['Terms of use', `
    <p class="hint">Last updated ${UPDATED}</p>
    <h3>Using the game</h3><p>By playing you agree to these terms. The game is free and provided as it is, without any guarantee that it will always be available or free of errors.</p>
    <h3>Fair play</h3><p>Do not use offensive names, impersonate others, disrupt rooms, automate requests or try to access other people's accounts. Rooms or accounts that do may be removed.</p>
    <h3>Accounts</h3><p>You are responsible for your password and what happens under your account. Passwords cannot currently be reset.</p>
    <h3>Content</h3><p>Player data, ratings and values are for entertainment and may be wrong. They are not real market prices. Third-party names and badges belong to their owners.</p>
    <h3>Liability and changes</h3><p>As far as the law allows, the developer is not liable for losses from using the game. The game and these terms may change; continuing to play means you accept the change.</p>
    <p>Questions: ${CONTACT}</p>`],
  privacy: ['Privacy', `
    <p class="hint">Last updated ${UPDATED}</p>
    <h3>Stored on the server</h3><ul><li>If you make an account: your username, a salted hash of your password, friends, requests and invites. Sign-in sessions last 30 days.</li>
    <li>In online rooms: display names, picks and votes. Rooms expire after a period without activity.</li>
    <li>Your network address, in counters that limit abuse, for up to one hour.</li></ul>
    <h3>Stored on your device</h3><p>Saved matches, names, settings, presets, your sign-in token and what the computer learner has studied. Clearing your browser data removes them.</p>
    <h3>Other services</h3><p>The game is hosted on Vercel, online data is kept in Upstash Redis, and fonts load from Google Fonts. These providers may log technical data such as your network address.</p>
    <p>The game has no advertising and no analytics trackers. Data is not sold.</p>
    <h3>Deleting your data</h3><p>There is no delete button yet. Ask through ${CONTACT}, and do not post passwords or personal details publicly.</p>`],
};

function openPage(id) {
  const [title, body] = PAGES[id];
  $('#infoTitle').textContent = title;
  $('#infoBody').innerHTML = body;
  if (!$('#infoBox').open) $('#infoBox').showModal();
  $('#infoBody').scrollTop = 0;
}
$('#menuBtn').onclick = () => { $('#menuLab').hidden = $('#setup').hidden; $('#menu').showModal(); };
$('#menuClose').onclick = () => $('#menu').close();
$('#infoClose').onclick = () => $('#infoBox').close();
$('#menuLab').onclick = () => { $('#menu').close(); openLab('setup'); };
$('#menu').addEventListener('click', e => { if (e.target == $('#menu')) $('#menu').close(); }); // tap outside
document.addEventListener('click', e => {
  const link = e.target.closest('[data-page]');
  if (!link) return;
  e.preventDefault();
  openPage(link.dataset.page);
  if ($('#menu').open) $('#menu').close();
});
$('#boot').remove(); // every script has run, so the real screen is showing
if (PAGES[location.hash.slice(1)]) openPage(location.hash.slice(1));
