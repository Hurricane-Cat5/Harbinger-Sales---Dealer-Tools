const { getSessionFromRequest } = require('../../lib/auth');

module.exports = async (req, res) => {
  const session = getSessionFromRequest(req);
  if (!session) {
    res.status(401).json({ error: 'Not signed in' });
    return;
  }
  res.status(200).json(session);
};
