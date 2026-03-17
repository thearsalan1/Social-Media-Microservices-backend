require("dotenv").config();
const express = require("express");
const helmet = require("helmet");
const cors = require("cors");
const redis = require("ioredis");
const { RateLimiterRedis } = require("rate-limiter-flexible");
const { rateLimit } = require("express-rate-limit");
const { RedisStore } = require("rate-limit-redis");
const routes = require("./routes/identity-service");
const errorHandler = require("./middlewares/errorHandler");
const logger = require("./utils/logger");
const connectDB = require("./config/db");

const redisClient = new redis(process.env.REDIS_URL);
const PORT = process.env.PORT;

const app = express();

// middlewares
app.use(helmet());
app.use(cors());
app.use(express.json());

const rateLimiter = new RateLimiterRedis({
  storeClient: redisClient,
  keyPrefix: "middleware",
  points: 10,
  duration: 1,
});

app.use((req, res, next) => {
  rateLimiter
    .consume(req.ip)
    .then(() => next())
    .catch(() => {
      logger.warn(`Rate limit exceeded for IP : ${req.ip}`);
      res.status(429).json({ success: false, message: "Too many requests" });
    });
});

app.use((req, res, next) => {
  logger.info(`Recieved ${req.method} request to ${req.url}`);
  logger.info(`Request body, ${req.body}`);
  next();
});

// IP based rate limiting for sensitive endpoints
const sensitiveEndPointRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 50,
  standardHeaders: true,
  legacyHeaders: false,
  handler: (req, res) => {
    logger.warn(`Sensitive endpoint rate limit exceeded for IP: ${req.ip}`);
    res.status(429).json({ success: false, message: "To many requests" });
  },
  store: new RedisStore({
    sendCommand: (...args) => redisClient.call(...args),
  }),
});

// apply this sensitiveEndPointRateLimiter
app.use("/api/auth/register", sensitiveEndPointRateLimiter);

// Routes
app.use("/api/auth", routes);

// error handler
app.use(errorHandler);

connectDB();
app.listen(PORT, () => {
  logger.info(`Identity service running on port http://localhost:${PORT}`);
});

process.on("unhandledRejection", (reason, promise) => {
  logger.error("Unhandled Rejection at ", promise, "reason:", reason);
});
