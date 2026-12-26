const jwt = require('jsonwebtoken');
const User = require('../model/User');

// 2. Protect routes: make sure the user is signed in
const protect = async (req, res, next) => {
  try {
    // 1. Read the token from the Authorization header
    let token;
    const authHeader = req.headers.authorization;

    if (authHeader && authHeader.startsWith('Bearer ')) {
      token = authHeader.split(' ')[1];// 'Bearer token' => ['Bearer','token']
    }

    // 2. Stop when no token was provided
    if (!token) {
      return res.status(401).json({
        status: 'fail',
        message: 'You are not signed in. Please sign in to get access.',
      });
    }

    // 3. Verify the token with the secret from .env
    const decoded = jwt.verify(token, process.env.JWT_SECRET); // {id + iat + exp}

    // 4. Find the user in the database
    const currentUser = await User.findById(decoded.id);
    if (!currentUser) {
      return res.status(401).json({
        status: 'fail',
        message: 'The user belonging to this token no longer exists.',
      });
    }

    // 5. Attach the user to the request for the controllers
    req.user = currentUser;
    next();
  } catch (error) {
    return res.status(401).json({
      status: 'fail',
      message: 'Invalid or expired token. Please sign in again.',
    });
  }
};

// 3. Only let admin users through
const requireAdmin = (req, res, next) => {
  // 1. Reject anyone whose role is not admin
  if (req.user.role !== 'admin') {
    return res.status(403).json({
      status: 'fail',
      message: 'You do not have permission to perform this action',
    });
  }

  // 2. The user is an admin, so continue
  next();
};

module.exports = { protect,requireAdmin };