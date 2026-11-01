const asyncHandler = require('express-async-handler');
const crypto = require('crypto');
const User = require('../models/User');
const generateToken = require('../utils/generateToken');
const { emailEnabled, sendPasswordReset } = require('../utils/email');
const { validatePassword } = require('../utils/passwordPolicy');
const bcrypt = require('bcryptjs');

const MAX_FAILED_LOGINS = 5;
const LOCK_MINUTES = 15;
// Used to spend the same time on unknown emails as on real ones (no timing hint).
const DUMMY_HASH = bcrypt.hashSync('timing-equaliser-1', 10);

// Coerce to a lowercase string so a JSON body like {"email": {"$gt": ""}}
// can never reach a Mongo query as an operator object.
const normalizeEmail = (value) => String(value ?? '').trim().toLowerCase();

/**
 * @desc    Register a new user
 * @route   POST /api/auth/register
 * @access  Public
 */
const registerUser = asyncHandler(async (req, res) => {
  const name = String(req.body.name ?? '').trim();
  const email = normalizeEmail(req.body.email);
  const password = String(req.body.password ?? '');
  const phone = req.body.phone ? String(req.body.phone).trim() : undefined;

  if (!name || !email || !password) {
    res.status(400);
    throw new Error('Please provide name, email, and password');
  }

  const passwordProblem = validatePassword(password);
  if (passwordProblem) {
    res.status(400);
    throw new Error(passwordProblem);
  }

  const userExists = await User.findOne({ email });

  if (userExists) {
    res.status(400);
    throw new Error('A user with that email already exists');
  }

  // Password hashing happens automatically via the pre('save') hook
  // defined on the User model - we just pass the plain password here.
  const user = await User.create({ name, email, password, phone });

  if (user) {
    res.status(201).json({
      success: true,
      data: {
        _id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        token: generateToken(user._id),
      },
    });
  } else {
    res.status(400);
    throw new Error('Invalid user data');
  }
});

/**
 * @desc    Authenticate a user and return a token
 * @route   POST /api/auth/login
 * @access  Public
 */
const loginUser = asyncHandler(async (req, res) => {
  const email = normalizeEmail(req.body.email);
  const password = String(req.body.password ?? '');

  if (!email || !password) {
    res.status(400);
    throw new Error('Please provide email and password');
  }

  // .select('+password') is required here because the User model excludes
  // the password field by default (select: false).
  const user = await User.findOne({ email }).select('+password +failedLoginAttempts +lockUntil');

  if (user && user.lockUntil && user.lockUntil > Date.now()) {
    const minutes = Math.ceil((user.lockUntil - Date.now()) / 60000);
    res.status(429);
    throw new Error(`Too many failed attempts. Try again in ${minutes} minute${minutes === 1 ? '' : 's'}.`);
  }

  if (!user) {
    await bcrypt.compare(password, DUMMY_HASH);
  }

  const passwordMatches = user ? await user.matchPassword(password) : false;

  if (user && !passwordMatches) {
    const attempts = (user.failedLoginAttempts || 0) + 1;
    const update =
      attempts >= MAX_FAILED_LOGINS
        ? { failedLoginAttempts: 0, lockUntil: new Date(Date.now() + LOCK_MINUTES * 60000) }
        : { failedLoginAttempts: attempts };
    await User.updateOne({ _id: user._id }, { $set: update });
    if (attempts >= MAX_FAILED_LOGINS) console.warn(`Account ${user._id} locked for ${LOCK_MINUTES} minutes after repeated failed logins`);
  }

  if (user && passwordMatches) {
    if (user.failedLoginAttempts || user.lockUntil) {
      await User.updateOne({ _id: user._id }, { $set: { failedLoginAttempts: 0 }, $unset: { lockUntil: 1 } });
    }
    res.status(200).json({
      success: true,
      data: {
        _id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        token: generateToken(user._id),
      },
    });
  } else {
    res.status(401);
    throw new Error('Invalid email or password');
  }
});

/**
 * @desc    Get the currently logged-in user's profile
 * @route   GET /api/auth/me
 * @access  Private (requires a valid token)
 */
const getMe = asyncHandler(async (req, res) => {
  // req.user is set by the protect middleware after verifying the token.
  res.status(200).json({
    success: true,
    data: req.user,
  });
});

/**
 * @desc    Request a password reset. Generates a reset token.
 * @route   POST /api/auth/forgot-password
 * @access  Public
 *
 * NOTE: This project has no email service configured, so instead of
 * emailing the reset link, we return it directly in the response. In a
 * production system, you would send resetUrl by email instead of
 * returning it to the client.
 */
const genericResetResponse = {
  success: true,
  message: 'If an account with that email exists, a reset link has been sent.',
};

const forgotPassword = asyncHandler(async (req, res) => {
  const email = normalizeEmail(req.body.email);

  if (!email) {
    res.status(400);
    throw new Error('Please provide an email');
  }

  const user = await User.findOne({ email });

  // Don't reveal whether the email exists - respond the same way either
  // way. But since we're returning the link directly (no email service),
  // we only have a link to give back when the user actually exists.
  if (!user) {
    return res.status(200).json(genericResetResponse);
  }

  const rawToken = user.generatePasswordResetToken();
  await user.save();

  const resetUrl = `${process.env.CLIENT_URL}/reset-password/${rawToken}`;

  // SECURITY: the reset link must only ever reach the account owner, so it is
  // emailed to them and never returned to whoever made the request.
  if (emailEnabled()) {
    sendPasswordReset({ to: user.email, name: user.name, resetUrl });
    return res.status(200).json(genericResetResponse);
  }

  // No email provider configured. Development only: return the link directly
  // as a stand-in. In production, withhold it and log a warning instead.
  if (process.env.NODE_ENV === 'production') {
    console.warn('Password reset requested but RESEND_API_KEY is not set; no email was sent');
    return res.status(200).json(genericResetResponse);
  }

  res.status(200).json({
    success: true,
    message: 'Reset link generated (development only, email not configured).',
    resetUrl,
  });
});

/**
 * @desc    Reset a password using a valid reset token
 * @route   PUT /api/auth/reset-password/:token
 * @access  Public
 */
const resetPassword = asyncHandler(async (req, res) => {
  const password = String(req.body.password ?? '');

  const resetProblem = validatePassword(password);
  if (resetProblem) {
    res.status(400);
    throw new Error(resetProblem);
  }

  const hashedToken = crypto
    .createHash('sha256')
    .update(req.params.token)
    .digest('hex');

  const user = await User.findOne({
    resetPasswordToken: hashedToken,
    resetPasswordExpire: { $gt: Date.now() },
  }).select('+resetPasswordToken +resetPasswordExpire');

  if (!user) {
    res.status(400);
    throw new Error('This reset link is invalid or has expired');
  }

  user.password = password; // Hashed automatically by the pre('save') hook
  user.resetPasswordToken = undefined;
  user.resetPasswordExpire = undefined;
  await user.save();

  res.status(200).json({
    success: true,
    data: {
      _id: user._id,
      name: user.name,
      email: user.email,
      role: user.role,
      token: generateToken(user._id),
    },
  });
});

/**
 * @desc    Update the logged-in user's profile
 * @route   PUT /api/auth/me
 * @access  Private
 */
const updateProfile = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user._id);

  const name = String(req.body.name ?? user.name).trim();
  if (!name) {
    res.status(400);
    throw new Error('Name cannot be empty');
  }

  user.name = name;
  if (req.body.phone !== undefined) user.phone = String(req.body.phone).trim();
  if (req.body.address && typeof req.body.address === 'object') {
    user.address = {
      street: String(req.body.address.street ?? '').trim(),
      city: String(req.body.address.city ?? '').trim(),
      state: String(req.body.address.state ?? '').trim(),
    };
  }
  await user.save();

  res.status(200).json({ success: true, data: user });
});

/**
 * @desc    Change the logged-in user's password
 * @route   PUT /api/auth/me/password
 * @access  Private
 */
const changePassword = asyncHandler(async (req, res) => {
  const currentPassword = String(req.body.currentPassword ?? '');
  const newPassword = String(req.body.newPassword ?? '');

  const newProblem = validatePassword(newPassword);
  if (newProblem) {
    res.status(400);
    throw new Error(newProblem);
  }

  const user = await User.findById(req.user._id).select('+password');

  if (!(await user.matchPassword(currentPassword))) {
    res.status(401);
    throw new Error('Your current password is incorrect');
  }

  user.password = newPassword; // Hashed by the pre('save') hook
  await user.save();

  res.status(200).json({ success: true, message: 'Password updated' });
});

module.exports = {
  registerUser,
  loginUser,
  getMe,
  updateProfile,
  changePassword,
  forgotPassword,
  resetPassword,
};