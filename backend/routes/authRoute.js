// LESSON 2 - STEPS 3-4: Authentication routes
// PURPOSE: connect auth URLs the current-user route

// 1. Load Express Router, the auth controller,
const express = require('express');
const {
  signup,
  signin,
  signout,
  getMe,
  startGithubSignin,
  finishGithubSignin,
} = require('../controller/authController');
const { protect } = require('../middleware/auth');

// 2. Create the auth router
const router = express.Router();

// 3. Public auth routes
// 3.1 Create a cashier account and return a token
router.post('/signup', signup);
// 3.2 Sign in and return a token
router.post('/signin', signin);
router.get('/github', startGithubSignin);
router.get('/github/callback', finishGithubSignin);

router.get('/me', protect, getMe);
// 3.3 Return a signout message
router.get('/signout', signout);

// 5. Export the router for app.js
module.exports = router;
