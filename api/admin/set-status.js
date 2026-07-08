const { getSupabase } = require('../../lib/supabase');
const { requireSuperAdmin, ALLOWED_DOMAIN } = require('../../lib/auth');

module.exports = async (req, res) => {
  if (req.method !== 'POST') {
    res.status(405).json({ error: 'Method not allowed' });
    return;
  }

  const session = requireSuperAdmin(req);
  if (!session) {
    res.status(403).json({ error: 'Super Admin access required' });
    return;
  }

  const { email, status, role } = req.body || {};
  const normalizedEmail = (email || '').toLowerCase();

  if (!normalizedEmail || !normalizedEmail.endsWith(`@${ALLOWED_DOMAIN}`)) {
    res.status(400).json({ error: 'Invalid email' });
    return;
  }
  if (status && !['active', 'blocked'].includes(status)) {
    res.status(400).json({ error: 'Invalid status' });
    return;
  }
  if (role && !['user', 'super_admin'].includes(role)) {
    res.status(400).json({ error: 'Invalid role' });
    return;
  }
  // Guardrail: a Super Admin can't lock themselves out.
  if (normalizedEmail === session.email.toLowerCase() && status === 'blocked') {
    res.status(400).json({ error: 'You cannot block your own account' });
    return;
  }

  const updates = {};
  if (status) updates.status = status;
  if (role) updates.role = role;

  if (Object.keys(updates).length === 0) {
    res.status(400).json({ error: 'Nothing to update' });
    return;
  }

  const supabase = getSupabase();
  const { error } = await supabase.from('users').update(updates).eq('email', normalizedEmail);

  if (error) {
    res.status(500).json({ error: 'Database error' });
    return;
  }

  res.status(200).json({ ok: true });
};
