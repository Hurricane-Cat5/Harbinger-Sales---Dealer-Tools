const { getSupabase } = require('../../lib/supabase');
const { requireSuperAdmin } = require('../../lib/auth');

// Every function in /api/admin/* re-checks the session server-side.
// The admin.html page's own role check is just for UI convenience.
module.exports = async (req, res) => {
  const session = requireSuperAdmin(req);
  if (!session) {
    res.status(403).json({ error: 'Super Admin access required' });
    return;
  }

  const supabase = getSupabase();
  const { data, error } = await supabase
    .from('users')
    .select('email, name, role, status, login_count, last_login_at, created_at')
    .order('last_login_at', { ascending: false, nullsFirst: false });

  if (error) {
    res.status(500).json({ error: 'Database error' });
    return;
  }

  res.status(200).json({ users: data });
};
