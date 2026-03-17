require("dotenv").config();
const mongoose = require("mongoose");
const logger = require("../utils/logger");

async function connectDB() {
  try {
    const conn = await mongoose.connect(process.env.MONGO_URI);
    if (conn) {
      logger.info("MongoDB connected successfully");
    }
  } catch (error) {
    logger.error("Error in connecting to mongoDB");
    process.exit(1);
  }
}

module.exports = connectDB;
