const express = require("express");
const {
  registerUser,
  LoginUser,
  refreshTokenUser,
  LogOut,
} = require("../controllers/identity-controller");

const router = express.Router();

router.post("/register", registerUser);
router.post("/login", LoginUser);
router.post("/refresh-token", refreshTokenUser);
router.post("/logout", LogOut);

module.exports = router;
