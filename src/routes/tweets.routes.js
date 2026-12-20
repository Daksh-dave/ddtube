const { createTweet, getUserTweets, updateTweet, deleteTweet } = require("../controllers/tweet.controller")
const verifyJwt = require("../middlewares/auth.middleware")
const Router = require("express").Router
const router = Router()
const upload = require("../middlewares/multer")

router.route("/createtweet").post(verifyJwt,upload.single("coverPhoto"),createTweet)
router.route("/getusertweets").get(verifyJwt,getUserTweets)
router.route("/:tweetId/updatetweet").patch(verifyJwt,upload.single("coverPhoto"),updateTweet)
router.route("/:tweetId/deletetweet").delete(verifyJwt,deleteTweet)
module.exports = router