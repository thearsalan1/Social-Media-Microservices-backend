const logger = require("../utils/logger");
const Search = require("../models/Search");

async function handlePostCreated(event) {
  try {
    const newSearchPost = new Search({
      postId: event.postId,
      userId: event.userId,
      content: event.content,
      createdAt: event.createdAt,
    });

    await newSearchPost.save();
    logger.info(
      `Search post created: ${event.postId}, ${newSearchPost.id.toString()}`,
    );
  } catch (error) {
    logger.error(error, "Error handling post creation error");
  }
}
async function handlePostDeleted(event) {
  try {
    await Search.findOneAndDelete({ postId: event.postId });
    logger.info("Error handling post deletion successfully");
  } catch (error) {
    logger.error(error, "Error handling post deletion error");
  }
}

module.exports = { handlePostCreated, handlePostDeleted };
