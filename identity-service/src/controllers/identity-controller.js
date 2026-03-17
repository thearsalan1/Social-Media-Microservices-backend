const logger = require("../utils/logger");
const { validateRegistration, validateLogin } = require("../utils/validation");
const User = require("../models/User");
const generateToken = require("../utils/generateToken");
const RefreshToken = require("../models/RefreshToken");

// Register User
const registerUser = async (req, res) => {
  logger.info("Registration endpoint hit...");
  try {
    const { error } = validateRegistration(req.body);
    if (error) {
      logger.warn(`Validation error: ${error.details[0].message}`);
      return res.status(400).json({
        success: false,
        message: error.details[0].message,
      });
    }

    const { email, password, username } = req.body;

    let user = await User.findOne({ $or: [{ email }, { username }] });
    if (user) {
      logger.warn("User already exists");
      return res.status(400).json({
        success: false,
        message: "User already exists",
      });
    }

    user = new User({ email, password, username });
    await user.save();

    logger.info(`User created successfully: ${user._id}`);

    const { accessToken, refreshToken } = await generateToken(user);

    res.status(201).json({
      success: true,
      message: "User created successfully!",
      accessToken,
      refreshToken,
    });
  } catch (e) {
    logger.error(`Registration error: ${e.message}`);
    res.status(500).json({
      success: false,
      message: "Internal server error",
    });
  }
};

// Login User
const LoginUser = async (req, res) => {
  logger.info("Login endpoint hit");
  try {
    const { error } = validateLogin(req.body);
    if (error) {
      logger.warn(`Validation error: ${error.details[0].message}`);
      return res.status(400).json({
        success: false,
        message: error.details[0].message,
      });
    }
    const { email, password } = req.body;

    const user = await User.findOne({ email });
    if (!user) {
      logger.warn("User not found");
      return res.status(400).json({
        success: false,
        message: "Invalid Credentials",
      });
    }

    const isValidPassword = await user.comparePassword(password);

    if (!isValidPassword) {
      logger.warn("Invalid credentials");
      return res.status(400).json({
        success: false,
        message: "Invalid Credentials",
      });
    }

    const { accessToken, refreshToken } = await generateToken(user);
    res.json({
      accessToken,
      refreshToken,
      userId: user._id,
    });
  } catch (e) {
    logger.error(`LoginUser error: ${e.message}`);
    res.status(500).json({
      success: false,
      message: "Internal server error",
    });
  }
};

// Refresh Token
const refreshTokenUser = async (req, res) => {
  logger.info("Refresh Token endpoint hit...");
  try {
    const { refreshToken } = req.body;
    if (!refreshToken) {
      logger.warn("Refresh token is missing");
      return res.status(400).json({
        success: false,
        message: "Refresh Token missing",
      });
    }
    const storedToken = await RefreshToken.findOne({ token: refreshToken });

    if (!storedToken || storedToken.expiredAt < new Date()) {
      logger.warn("Invalid or Expired Token");
      return res.status(401).json({
        success: false,
        message: "Invalid or Expired Token",
      });
    }
    const user = await User.findById(storedToken.user);
    if (!user) {
      logger.warn("User not found");
      return res.status(401).json({
        success: false,
        message: "User not found",
      });
    }

    const { newAccessToken, newRefreshToken } = await generateToken(user);

    await RefreshToken.deleteOne({ _id: storedToken._id });
    res.json({
      accessToken: newAccessToken,
      refreshToken: newRefreshToken,
    });
  } catch (e) {
    logger.error(`RefreshToken error: ${e.message}`);
    res.status(500).json({
      success: false,
      message: "Internal server error",
    });
  }
};

// Logout
const LogOut = async (req, res) => {
  logger.warn("Logout user endpint hit...");
  try {
    const { refreshToken } = req.body;
    if (!refreshToken) {
      logger.warn("Refresh token is missing");
      return res.status(400).json({
        success: false,
        message: "Refresh Token missing",
      });
    }

    await RefreshToken.deleteOne({ token: refreshToken });
    logger.info("Refresh Token feleted for logout");
    res.json({
      success: false,
      message: "Logout successfully",
    });
  } catch (e) {
    logger.error(`Logout error: ${e.message}`);
    res.status(500).json({
      success: false,
      message: "Internal server error",
    });
  }
};

module.exports = { registerUser, LoginUser, refreshTokenUser, LogOut };