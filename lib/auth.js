const jwt = require('jsonwebtoken');
const cookie = require('cookie');

const SESSION_COOKIE = 'harbinger_session';
const ALLOWED_DOMAIN = 'harbingermotors.com';

function getSecret() {
  const secret = process.env.SESSION_SECRET;
  if (!secret) throw new Error('Missing SESSION_SECRET environment variable');
  return secret;
}

function signSession(payload) {
  return jwt.sign(payload, getSecret(), { expiresIn: '12h' });
}

function verifySession(token) {
  try {
    return jwt.verify(token, getSecret());
  } catch (err) {
    return null;
  }
}

function getSessionFromRequest(req) {
  const cookies = cookie.parse(req.headers.cookie || '');
  const token = cookies[SESSION_COOKIE];
  if (!token) return null;
  return verifySession(token);
}

function setSessionCookie(res, token) {
  res.setHeader('Set-Cookie', cookie.serialize(SESSION_COOKIE, token, {
    httpOnly: true,
    secure: true,
    sameSite: 'lax',
    path: '/',
    maxAge: 60 * 60 * 12, // 12 hours, matches token expiry
  }));
}

function clearSessionCookie(res) {
  res.setHeader('Set-Cookie', cookie.serialize(SESSION_COOKIE, '', {
    httpOnly: true,
    secure: true,
    sameSite: 'lax',
    path: '/',
    maxAge: 0,
  }));
}

// Returns the session only if it belongs to an active super_admin.
// Every admin API route must call this — the admin.html page's own
// role check is just UI convenience, not a security boundary.
function requireSuperAdmin(req) {
  const session = getSessionFromRequest(req);
  if (!session || session.role !== 'super_admin') return null;
  return session;
}

module.exports = {
  SESSION_COOKIE,
  ALLOWED_DOMAIN,
  signSession,
  verifySession,
  getSessionFromRequest,
  setSessionCookie,
  clearSessionCookie,
  requireSuperAdmin,
};
