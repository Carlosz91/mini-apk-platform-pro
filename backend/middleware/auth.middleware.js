const { TOKEN } = require('../config/config');

const checkAuth = (req, res, next) => {
  const token = req.headers.authorization;

  if (!token || token !== `Bearer ${TOKEN}`) {
    return res.status(401).json({ message: 'No autorizado' });
  }

  next();
};

module.exports = checkAuth;
