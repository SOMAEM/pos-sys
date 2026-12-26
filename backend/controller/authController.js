// LESSON 2 - STEPS 3-4: Authentication controller
// PURPOSE: sign up, sign in, sign out, and return the current user

// 1. Load JWT and User model
const jwt = require('jsonwebtoken');
const User = require('../model/User');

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

module.exports = { signup, signin, signout, getMe };
