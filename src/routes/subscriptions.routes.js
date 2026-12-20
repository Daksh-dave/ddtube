const Router = require("express").Router
const { toggleSubscription, getchannelsubscriber, getSubscribedchannel } = require("../controllers/subscription.controller")
const verifyJwt = require("../middlewares/auth.middleware")
const router = Router()


router.route("/:channelId/togglesubscription").patch(verifyJwt,toggleSubscription)
router.route("/:channelId/getchannelsubscriber").get(verifyJwt,getchannelsubscriber)
router.route("/getsubscribedchannel").get(verifyJwt,getSubscribedchannel)

module.exports = router