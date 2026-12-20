const { getChannelStats, getChannelVideos } = require("../controllers/dashboard.controller")
const verifyJwt = require("../middlewares/auth.middleware")
const Router = require("express").Router
const router = Router()


router.route("/getchannelstats").get(verifyJwt,getChannelStats)
router.route("/getchannelvideos").get(verifyJwt,getChannelVideos)

module.exports = router