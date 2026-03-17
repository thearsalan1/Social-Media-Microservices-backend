require("dotenv").config();
const express = require("express");
const Redis = require("ioredis");
const cors = require("cors");
const helmet = require("helmet");
const errorHandler = require("./middleware/errorHandler");
const logger = require("./utils/logger");
const { consumeEvent, connectRabbitMQ } = require("./utils/RabbitMQ");
const connectDB = require("./config/db");
const router = require("./routes/searchRoutes");
const {
  handlePostCreated,
  handlePostDeleted,
} = require("./eventHandlers/search-eventHandler");

const app = express();
const PORT = process.env.PORT || 3004;

const redisClient = new Redis(process.env.REDIS_URL);

app.use(helmet());
app.use(cors());
app.use(express.json());

connectDB();

app.use((req, res, next) => {
  logger.info(`Recieved ${req.method} request to ${req.url}`);
  logger.info(`Request body ${req.body}`);
  next();
});

app.use("/api/search", router);

app.use(errorHandler);

async function startServer() {
  try {
    await connectRabbitMQ();
    await consumeEvent("post.created", handlePostCreated);
    await consumeEvent("post.deleted", handlePostDeleted);
    app.listen(PORT, () => {
      logger.info(`Search service is running at http://localhost:${PORT}`);
    });
  } catch (error) {
    logger.error(error, "Failed to start search service");
    process.exit(1);
  }
}

startServer();
