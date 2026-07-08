const { OAuth2Client } = require('google-auth-library');
const { getSupabase } = require('../../lib/supabase');
const { ALLOWED_DOMAIN, signSession, setSessionCookie } = require('../../lib/auth');

const client = new OAuth2Client(process.env.GOOGLE_CLIENT_ID);

module.exports = async (req, res) => {
  if (req.method !== 'POST') {
    res.status(405).json({ error: 'Method not allowed' });
    return;
  }

  const { credential } = req.body || {};
  if (!credential) {
    res.status(400).json({ error: 'Missing credential' });
    return;
  }

  // 1. Verify the Google ID token's signature and audience server-side.
  //    Never trust a token that was only checked in the browser.
  let payload;
  try {
    const ticket = await client.verifyIdToken({
      idToken: credential,
      audience: process.env.GOOGLE_CLIENT_ID,
    });
    payload = ticket.getPayload();
  } catch (err) {
    res.status(401).json({ error: 'Invalid Google token' });
    return;
  }

  const email = (payload.email || '').toLowerCase();
  const domain = email.split('@')[1];

  // 2. Enforce the company domain restriction server-side too (defense in
  //    depth — don't rely solely on Google Workspace / client config).
  if (!payload.email_verified || domain !== ALLOWED_DOMAIN) {
    res.status(403).json({ error: `Access restricted to @${ALLOWED_DOMAIN} accounts` });
    return;
  }

  const supabase = getSupabase();
  const ip = (req.headers['x-forwarded-for'] || req.socket.remoteAddress || '').toString();
  const userAgent = req.headers['user-agent'] || '';

  const { data: existingUser, error: fetchError } = await supabase
    .from('users')
    .select('*')
    .eq('email', email)
    .maybeSingle();

  if (fetchError) {
    res.status(500).json({ error: 'Database error looking up user' });
    return;
  }

  const bootstrapSuperAdmin = !!process.env.INITIAL_SUPER_ADMIN_EMAIL
    && process.env.INITIAL_SUPER_ADMIN_EMAIL.toLowerCase() === email;

  let user = existingUser;

  if (!user) {
    const { data: newUser, error: insertError } = await supabase
      .from('users')
      .insert({
        email,
        name: payload.name || null,
        role: bootstrapSuperAdmin ? 'super_admin' : 'user',
        status: 'active',
        login_count: 0,
      })
      .select()
      .single();

    if (insertError) {
      res.status(500).json({ error: 'Database error creating user' });
      return;
    }
    user = newUser;
  }

  // 3. Blocked users are rejected here, server-side — the landing page
  //    never even receives a session cookie for them.
  if (user.status === 'blocked') {
    await supabase.from('login_events').insert({
      email,
      ip_address: ip,
      user_agent: userAgent,
      result: 'blocked',
    });
    res.status(403).json({ error: 'Your access has been blocked. Contact your Super Admin.' });
    return;
  }

  if (bootstrapSuperAdmin && user.role !== 'super_admin') {
    await supabase.from('users').update({ role: 'super_admin' }).eq('email', email);
    user.role = 'super_admin';
  }

  await supabase
    .from('users')
    .update({
      last_login_at: new Date().toISOString(),
      login_count: (user.login_count || 0) + 1,
      name: payload.name || user.name,
    })
    .eq('email', email);

  // 4. Audit log entry for every successful login — this is what backs the
  //    Super Admin's "who is logging in" reporting.
  await supabase.from('login_events').insert({
    email,
    ip_address: ip,
    user_agent: userAgent,
    result: 'success',
  });

  const token = signSession({ email, role: user.role, name: payload.name || user.name });
  setSessionCookie(res, token);

  res.status(200).json({ email, role: user.role, name: payload.name || user.name });
};
