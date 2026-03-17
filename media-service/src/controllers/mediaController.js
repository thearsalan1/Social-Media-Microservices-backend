const {
  uploadMediaToCloudinary,
  deleteMediaFromCloudinary,
} = require("../utils/cloudinary");
const logger = require("../utils/logger");
const Media = require("../models/Media");
const mongoose = require("mongoose");

const uploadMedia = async (req, res) => {
  logger.info("Starting media upload");
  try {
    if (!req.file) {
      logger.error("No file found. Please add a file and try again");
      return res.status(400).json({
        success: false,
        message: "No file found. Please add a file and try again",
      });
    }

    const { originalname, mimetype, buffer } = req.file;
    const userId = new mongoose.Types.ObjectId(req.headers["x-user-id"]);

    logger.info(`File details : name = ${originalname}, type = ${mimetype}`);
    logger.info("Uploading to Cloudinary starting...");

    const cloudinaryUploadResult = await uploadMediaToCloudinary(req.file);

    logger.info(
      `Cloudinary upload successful. Public Id: ${cloudinaryUploadResult.public_id}`,
    );

    const newlyCreatedMedia = new Media({
      publicId: cloudinaryUploadResult.public_id,
      originalName: originalname,
      mimeType: mimetype,
      url: cloudinaryUploadResult.secure_url,
      userId,
    });

    await newlyCreatedMedia.save();

    res.status(201).json({
      success: true,
      mediaId: newlyCreatedMedia._id,
      url: newlyCreatedMedia.url,
      message: "Media upload is successful",
    });
  } catch (error) {
    logger.error("Error in uploading file", error);
    res.status(500).json({
      success: false,
      message: "Error in uploading post",
    });
  }
};

const getAllMedias = async (req, res) => {
  try {
    const result = await Media.find({});
    res.json(result);
  } catch (error) {
    logger.error("Error in getting all medias", error);
    res.status(500).json({
      success: false,
      message: "Error fetching medias",
    });
  }
};

module.exports = { uploadMedia, getAllMedias };
