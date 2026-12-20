const { toggleVideoLike, toggleTweetLike, toggleCommentLike, getLikedVideos } = require("../controllers/like.controller")
const verifyJwt = require("../middlewares/auth.middleware")
const  Router = require("express").Router
const router = Router()


router.route("/:videoId/togglevideolike").post(verifyJwt,toggleVideoLike)
router.route("/:tweetsId/toggletweetlike").post(verifyJwt,toggleTweetLike)
router.route("/:commentId/togglecommentlike").post(verifyJwt,toggleCommentLike)
router.route("/getlikedvideo").get(verifyJwt,getLikedVideos)

module.exports = router