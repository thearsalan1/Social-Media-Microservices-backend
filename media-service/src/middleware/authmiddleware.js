const logger = require("../utils/logger");

const authenticateRequest = (req, res, next) => {
  const userId = req.headers["x-user-id"];
  if (!userId) {
    logger.warn("Unauthorized request");
    return res.status(401).json({
      success: false,
      message: "Unauthorized user Login first",
    });
  }
  req.user = { userId };
  next();
};

module.exports = authenticateRequest;
