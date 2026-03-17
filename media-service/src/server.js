require("dotenv").config();
const express = require("express");
const cors = require("cors");
const helmet = require("helmet");
const mediaRoutes = require("./routes/mediaRoutes");
const errorHandler = require("./middleware/errorHandler");
const logger = require("./utils/logger");
const connectDB = require("./config/db");
const { connectRabbitMQ, consumeEvent } = require("./utils/RabbitMQ");
const { handlePostDeleted } = require("./eventHandlers/media-event-handlers");

const app = express();
const PORT = process.env.PORT || 3003;

app.use(helmet());
app.use(express.json());
app.use(cors());
connectDB();

app.use((req, res, next) => {
  logger.warn(`Recieved ${req.method} request to ${req.url}`);
  logger.warn(`Recieved body, ${req.body}`);
  next();
});

// RateLimiting

app.use(`/api/media`, mediaRoutes);

app.use(errorHandler);

async function startServer() {
  try {
    await connectRabbitMQ();

    // Consuming key
    await consumeEvent("post.deleted", handlePostDeleted);
    app.listen(PORT, () => {
      logger.info(` Server is running at http://localhost:${PORT}`);
    });
  } catch (error) {
    logger.error("Failed to connect to server", error);
    process.exit(1);
  }
}

startServer();
