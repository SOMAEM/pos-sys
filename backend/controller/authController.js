// LESSON 2 - STEPS 3-4: Authentication controller
// PURPOSE: sign up, sign in, sign out, and return the current user

// 1. Load JWT and User model
const jwt = require('jsonwebtoken');
const crypto = require('crypto');
const User = require('../model/User');

const frontendUrl = () => process.env.FRONTEND_URL || 'http://localhost:5173';

const redirectToSignIn = (res, error) => {
  const url = new URL('/signin', frontendUrl());
  if (error) url.searchParams.set('github_error', error);
  return res.redirect(url.toString());
};

// 2. Helper to create a JWT token
const signToken = (id) => {
  return jwt.sign({ id }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN,
  });
};

// 3. Helper to format safe user output without password
const safeUser = (user) => {
  return {
    _id: user._id,
    username: user.username,
    email: user.email,
    role: user.role,
  };
};

const startGithubSignin = (req, res) => {
  const { GITHUB_CLIENT_ID, GITHUB_CALLBACK_URL } = process.env;
  if (!GITHUB_CLIENT_ID || !GITHUB_CALLBACK_URL || !process.env.JWT_SECRET) {
    return redirectToSignIn(res, 'not_configured');
  }

  const state = crypto.randomBytes(32).toString('hex');
  res.cookie('github_oauth_state', state, {
    httpOnly: true,
    sameSite: 'lax',
    secure: req.secure || GITHUB_CALLBACK_URL.startsWith('https://'),
    maxAge: 10 * 60 * 1000,
    path: '/api/auth/github/callback',
  });

  const url = new URL('https://github.com/login/oauth/authorize');
  url.searchParams.set('client_id', GITHUB_CLIENT_ID);
  url.searchParams.set('redirect_uri', GITHUB_CALLBACK_URL);
  url.searchParams.set('scope', 'read:user user:email');
  url.searchParams.set('state', state);
  return res.redirect(url.toString());
};

const finishGithubSignin = async (req, res) => {
  const callbackPath = '/api/auth/github/callback';
  res.clearCookie('github_oauth_state', {
    httpOnly: true,
    sameSite: 'lax',
    secure: req.secure || process.env.GITHUB_CALLBACK_URL?.startsWith('https://'),
    path: callbackPath,
  });

  const expectedState = (req.headers.cookie || '')
    .split(';')
    .map((part) => part.trim())
    .find((part) => part.startsWith('github_oauth_state='))
    ?.slice('github_oauth_state='.length);
  const receivedState = req.query.state;
  if (
    typeof receivedState !== 'string' ||
    typeof expectedState !== 'string' ||
    receivedState.length !== expectedState.length ||
    !crypto.timingSafeEqual(Buffer.from(receivedState), Buffer.from(expectedState))
  ) {
    return redirectToSignIn(res, 'invalid_state');
  }

  if (req.query.error || typeof req.query.code !== 'string') {
    return redirectToSignIn(res, 'cancelled');
  }

  const { GITHUB_CLIENT_ID, GITHUB_CLIENT_SECRET, GITHUB_CALLBACK_URL } = process.env;
  if (!GITHUB_CLIENT_ID || !GITHUB_CLIENT_SECRET || !GITHUB_CALLBACK_URL) {
    return redirectToSignIn(res, 'not_configured');
  }

  try {
    const tokenResponse = await fetch('https://github.com/login/oauth/access_token', {
      method: 'POST',
      headers: { Accept: 'application/json', 'Content-Type': 'application/json' },
      body: JSON.stringify({
        client_id: GITHUB_CLIENT_ID,
        client_secret: GITHUB_CLIENT_SECRET,
        code: req.query.code,
        redirect_uri: GITHUB_CALLBACK_URL,
      }),
    });
    const tokenData = await tokenResponse.json();
    if (!tokenResponse.ok || !tokenData.access_token) {
      return redirectToSignIn(res, 'authentication_failed');
    }

    const githubHeaders = {
      Authorization: `Bearer ${tokenData.access_token}`,
      Accept: 'application/vnd.github+json',
      'X-GitHub-Api-Version': '2022-11-28',
    };
    const [profileResponse, emailsResponse] = await Promise.all([
      fetch('https://api.github.com/user', { headers: githubHeaders }),
      fetch('https://api.github.com/user/emails', { headers: githubHeaders }),
    ]);
    if (!profileResponse.ok || !emailsResponse.ok) {
      return redirectToSignIn(res, 'authentication_failed');
    }

    const [profile, emails] = await Promise.all([
      profileResponse.json(),
      emailsResponse.json(),
    ]);
    const verifiedEmail = emails.find((email) => email.primary && email.verified)?.email;
    if (!profile.id || !verifiedEmail) {
      return redirectToSignIn(res, 'verified_email_required');
    }

    let user = await User.findOne({ githubId: String(profile.id) });
    if (!user) {
      const normalizedEmail = verifiedEmail.toLowerCase().trim();
      user = await User.findOne({ email: normalizedEmail });

      if (user) {
        if (user.githubId && user.githubId !== String(profile.id)) {
          return redirectToSignIn(res, 'account_conflict');
        }
        user.githubId = String(profile.id);
        await user.save();
      } else {
        user = await User.create({
          username: profile.name || profile.login,
          email: normalizedEmail,
          password: crypto.randomBytes(32).toString('hex'),
          githubId: String(profile.id),
          role: 'cashier',
        });
      }
    }

    const token = signToken(user._id);
    const redirectUrl = new URL('/signin', frontendUrl());
    redirectUrl.hash = `token=${encodeURIComponent(token)}`;
    return res.redirect(redirectUrl.toString());
  } catch (error) {
    console.error('GitHub sign-in failed:', error);
    return redirectToSignIn(res, 'authentication_failed');
  }
};

// 4. Sign up a new cashier
const signup = async (req, res) => {
  try {
    // 1. Read input from request body
    const { username, email, password } = req.body;

    // 2. Validate required fields
    if (!username || !email || !password) {
      return res.status(400).json({
        status: 'fail',
        message: 'Please provide username, email and password',
      });
    }

    // 3. Normalize email
    const normalizedEmail = email.toLowerCase().trim();//' Admin@gmail.com '

    // 4. Check if email already exists
    const existingUser = await User.findOne({ email: normalizedEmail });
    if (existingUser) {
      return res.status(400).json({
        status: 'fail',
        message: 'Email already exists',
      });
    }

    // 5. Create user (always cashier role)
    const user = await User.create({
      username,
      email: normalizedEmail,
      password,
      role: 'cashier',
    });

    // 6. Sign token and send response
    const token = signToken(user._id);

    res.status(201).json({
      status: 'success',
      data: {
        token,
        user: safeUser(user),
      },
    });
  } catch (error) {
    res.status(500).json({
      status: 'error',
      message: error.message,
    });
  }
};

// 5. Sign in an existing user
const signin = async (req, res) => {
  try {
    // 1. Read email and password from request body
    const { email, password } = req.body;

    // 2. Validate required fields
    if (!email || !password) {
      return res.status(400).json({
        status: 'fail',
        message: 'Please provide email and password',
      });
    }

    // 3. Find user and include hidden password field
    const normalizedEmail = email.toLowerCase().trim();
    const user = await User.findOne({ email: normalizedEmail }).select('+password');

    // 4. Check password match, password is user password in db and user.password is the login password
    if (!user || !(await user.correctPassword(password, user.password))) {
      return res.status(401).json({
        status: 'fail',
        message: 'Incorrect email or password',
      });
    }

    // 5. Sign token and send response
    const token = signToken(user._id);

    res.status(200).json({
      status: 'success',
      data: {
        token,
        user: {
          id: user._id,
          name: user.username,
          email: user.email,
          role: user.role,
        },
      },
    });
  } catch (error) {
    res.status(500).json({
      status: 'error',
      message: error.message,
    });
  }
};

// 6. Sign out the user
const signout = (req, res) => {
  // A JWT cannot be cancelled on the server.
  // The client signs out by deleting its stored token.
  res.status(200).json({
    status: 'success',
    data: {
      message: 'Signed out successfully. Please remove your token on the client.',
    },
  });
};

// 7. Return the current user
const getMe = (req, res) => {
  res.status(200).json({
    status: 'success',
    data: {
      user: req.user,
    },
  });
};

module.exports = {
  signup,
  signin,
  signout,
  getMe,
  startGithubSignin,
  finishGithubSignin,
};
