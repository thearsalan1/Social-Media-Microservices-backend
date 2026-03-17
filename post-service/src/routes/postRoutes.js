const express = require("express");
const {
  createPost,
  getAllPosts,
  getPosts,
  deletePost,
} = require("../controllers/post-controller");
const authenticateRequest = require("../middleware/authmiddleware");

const router = express.Router();

router.use(authenticateRequest);

router.post("/create-post", createPost);
router.get("/all-posts", getAllPosts);
router.get("/:id", getPosts);
router.delete("/:id", deletePost);

module.exports = router;
