const Post = require("../models/Post");
const invalidatePostCache = require("../utils/InvalidateCache");
const logger = require("../utils/logger");
const { connectRabbitMQ, publishEvent } = require("../utils/rabbitmq");
const { validateCreatePost } = require("../utils/validation");

const createPost = async (req, res) => {
  console.log("Body in controller:", req.body);
  console.log("Type:", typeof req.body.content);
  console.log("Keys:", Object.keys(req.body));
  logger.info("Create Post endpoint hit...");
  try {
    const { error } = validateCreatePost(req.body);
    if (error) {
      logger.warn("Validation error", error.details[0].message);
      return res.status(400).json({
        success: false,
        message: error.details[0].message,
      });
    }
    logger.warn("Request body: " + JSON.stringify(req.body));
    const { content, mediaIds } = req.body;
    const newlyCreatedPost = new Post({
      user: req.user.userId,
      content,
      mediaIds: mediaIds || [],
    });

    await newlyCreatedPost.save();

    await publishEvent("post.created", {
      postId: newlyCreatedPost._id.toString(),
      userId: newlyCreatedPost.user.toString(),
      content: newlyCreatedPost.content,
      createdAt: newlyCreatedPost.createdAt,
    });

    await invalidatePostCache(req, newlyCreatedPost._id.toString());
    logger.info("Post created successfully ", newlyCreatedPost.toObject());
    res.status(201).json({
      success: true,
      message: "Post created successfully",
    });
  } catch (error) {
    logger.error("Error in creating post", error);
    res.status(500).json({
      success: false,
      message: "Internal server error",
    });
  }
};

const getAllPosts = async (req, res) => {
  logger.info("All Post endpoint hit...");
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const startIndex = (page - 1) * limit;

    const cacheKey = `posts:${page}:${limit}`;
    const cachedPosts = await req.redisClient.get(cacheKey);
    if (cachedPosts) {
      return res.json(JSON.parse(cachedPosts));
    }

    const [posts, totalposts] = await Promise.all([
      Post.find().sort({ createdAt: -1 }).skip(startIndex).limit(limit).lean(),
      Post.countDocuments(),
    ]);

    const result = {
      posts,
      currentPage: page,
      totalPage: Math.ceil(totalposts / limit),
      totalPosts: totalposts,
    };

    await req.redisClient.setex(cacheKey, 300, JSON.stringify(result));

    res.json(result);
  } catch (error) {
    logger.error("Error in fetching posts", error);
    res.status(500).json({
      success: false,
      message: "Internal server error",
    });
  }
};

const getPosts = async (req, res) => {
  logger.info("Get Post endpoint hit...");
  try {
    const postId = req.params.id;
    const cacheKey = `post:${postId}`;
    const cachedPost = await req.redisClient.get(cacheKey);
    if (cachedPost) {
      return res.json(JSON.parse(cachedPost));
    }
    const post = await Post.findById(postId);
    if (!post) {
      return res.status(404).json({
        success: false,
        message: "Post not found",
      });
    }
    await req.redisClient.setex(cacheKey, 3000, JSON.stringify(post));
    res.json(post);
  } catch (error) {
    logger.error("Error in fetching post", error);
    res.status(500).json({
      success: false,
      message: "Internal server error",
    });
  }
};

const deletePost = async (req, res) => {
  logger.info("Delete Post endpoint hit...");
  try {
    const postId = req.params.id;
    const post = await Post.findById(postId);
    if (!post) {
      return res.status(404).json({
        success: false,
        message: "Post not found",
      });
    }

    if (post.user.toString() !== req.user.userId) {
      return res.status(403).json({
        success: false,
        message: "You are not authorized to delete this post",
      });
    }
    await Post.findByIdAndDelete(postId);

    // publish post delete method
    await publishEvent("post.deleted", {
      postId: post._id.toString(),
      userId: req.user.userId,
      mediaIds: post.mediaIds,
    });

    await invalidatePostCache(req, postId.toString());
    res.json({
      success: true,
      message: "Post deleted successfully",
    });
  } catch (error) {
    logger.error("Error in Deleting post", error);
    res.status(500).json({
      success: false,
      message: "Internal server error",
    });
  }
};

module.exports = { createPost, getAllPosts, deletePost, getPosts };
