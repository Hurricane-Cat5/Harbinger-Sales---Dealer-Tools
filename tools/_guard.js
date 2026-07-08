// Drop <script src="/tools/_guard.js"></script> into the <head> of each of
// your existing HTML tool files. It checks for a valid session cookie on
// load and bounces anyone without one back to the login page — so a tool
// can't be reached by pasting its direct URL, only through the landing page.
(async function () {
  try {
    const res = await fetch('/api/auth/me', { credentials: 'same-origin' });
    if (!res.ok) throw new Error('no session');
  } catch (err) {
    window.location.href = '/index.html';
  }
})();
