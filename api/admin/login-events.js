const { getSupabase } = require('../../lib/supabase');
const { requireSuperAdmin } = require('../../lib/auth');

module.exports = async (req, res) => {
  const session = requireSuperAdmin(req);
  if (!session) {
    res.status(403).json({ error: 'Super Admin access required' });
    return;
  }

  const supabase = getSupabase();
  const { data, error } = await supabase
    .from('login_events')
    .select('*')
    .order('created_at', { ascending: false })
    .limit(200);

  if (error) {
    res.status(500).json({ error: 'Database error' });
    return;
  }

  res.status(200).json({ events: data });
};
