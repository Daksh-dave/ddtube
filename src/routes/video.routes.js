const Router = require("express").Router
const  upload = require("../middlewares/multer")
const verifyJwt = require("../middlewares/auth.middleware")

const { getAllVideos, publishAVideo, getVideoById, updateVideo, togglePublishStatus, deleteVideo } = require("../controllers/video.controller")

const router = Router()

router.route("/getallvideo").get(getAllVideos)
router.route("/publishvideo").post(verifyJwt,upload.fields([{
    name : "video",
    maxCount : 1
},{
    name : "thumbnail",
    maxCount : 1
}]),publishAVideo)
router.route("/:videoId").get(getVideoById)
router.route("/:videoId/updatedetails").patch(verifyJwt,upload.single("thumbnail"),updateVideo)
router.route("/:videoId/deletevideo").delete(verifyJwt,deleteVideo)
router.route("/:videoId/togglePublish").patch(verifyJwt,togglePublishStatus)

module.exports = router