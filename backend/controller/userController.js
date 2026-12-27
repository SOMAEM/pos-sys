//userController.js
const User = require("../model/User");

const createUser = async (req, res) => {
  try {
    const { username, email, password, role = 'cashier' } = req.body || {};

    if (
      typeof username !== 'string' ||
      typeof email !== 'string' ||
      typeof password !== 'string' ||
      !username.trim() ||
      !email.trim() ||
      !password
    ) {
      return res.status(400).json({
        status: 'fail',
        message: 'Username, email, and password are required.',
      });
    }

    if (password.length < 6) {
      return res.status(400).json({
        status: 'fail',
        message: 'Password must be at least 6 characters.',
      });
    }

    if (!['admin', 'cashier'].includes(role)) {
      return res.status(400).json({
        status: 'fail',
        message: 'Role must be admin or cashier.',
      });
    }

    const user = await User.create({
      username: username.trim(),
      email: email.trim().toLowerCase(),
      password,
      role,
    });

    return res.status(201).json({
      status: 'success',
      data: {
        user: {
          _id: user._id,
          username: user.username,
          email: user.email,
          role: user.role,
          createdAt: user.createdAt,
        },
      },
    });
  } catch (err) {
    if (err.code === 11000) {
      return res.status(409).json({
        status: 'fail',
        message: 'A user with this email already exists.',
      });
    }
    if (err.name === 'ValidationError') {
      return res.status(400).json({
        status: 'fail',
        message: err.message,
      });
    }
    return res.status(500).json({ status: 'fail', message: err.message });
  }
};

//find all users
const getAllUsers = async (req, res) => {
  try {
    const users = await User.find()
      .select('-password -githubId')
      .sort({ createdAt: -1 });
    res.status(200).json({
      status: 'success',
      data: { users },
    });
  } catch (err) {
    res.status(500).json({ status: 'fail', message: err.message });
  }
};

const findUserById = async (req, res) => {
  try {
    const user = await User.findById(req.params.id).select('-password -githubId');
    if (!user) {
      return res.status(404).json({ status: 'fail', message: 'User not found' });
    }
    res.status(200).json({ status: 'success', data: { user } });
  } catch (err) {
    res.status(500).json({ status: 'fail', message: err.message });
  }
};


const updateUser = async (req, res) => {
    try {
        const { username, email, role } = req.body;
        const updates = {};
        if (username !== undefined) updates.username = username;
        if (email !== undefined) updates.email = String(email).trim().toLowerCase();
        if (role !== undefined) updates.role = role;

        if (Object.keys(updates).length === 0) {
            return res.status(400).json({
                status: 'fail',
                message: 'Provide a username, email, or role to update.',
            });
        }

        if (
            req.user._id.toString() === req.params.id &&
            updates.role !== undefined &&
            updates.role !== 'admin'
        ) {
            return res.status(400).json({
                status: 'fail',
                message: 'You cannot remove your own admin role.',
            });
        }

        const user = await User.findByIdAndUpdate(req.params.id, updates, {
            new: true,
            runValidators: true,
        }).select('-password -githubId');

        if (!user) {
            return res.status(404).json({
                status: 'fail',
                message: 'User not found',
            });
        }

        res.status(200).json({
            status: 'success',
            message: 'User updated successfully',
            data: { user },
        });

    } catch (err) {
        res.status(500).json({
            status: 'fail',
            message: err.message
        });
    }
};


module.exports = { createUser, getAllUsers, findUserById, updateUser };
