const Media = require("../models/Media");
const { deleteMediaFromCloudinary } = require("../utils/cloudinary");
const logger = require("../utils/logger"); // ✅ added

const handlePostDeleted = async (event) => {
  const { postId, mediaIds } = event;
  try {
    // ✅ guard: skip if no media attached to the post
    if (!mediaIds || mediaIds.length === 0) {
      logger.info(`No media to delete for post ${postId}`);
      return;
    }

    const mediaToDelete = await Media.find({ _id: { $in: mediaIds } });

    await Promise.all(
      mediaToDelete.map(async (media) => {
        await deleteMediaFromCloudinary(media.publicId);
        await Media.findByIdAndDelete(media._id);
        logger.info(`Deleted media ${media._id} for post ${postId}`);
      }),
    );

    logger.info(`Processed deletion of all media for post ${postId}`);
  } catch (error) {
    logger.error("Error occured during media deletion", error);
  }
};

module.exports = { handlePostDeleted };
