const Router = require("express").Router
const {loginUser, registerUser,logout, refreshAccessToken,changeCurrentPassword, getCurrentUser, updateAccountDetails, updateUserAvatar, updateUserCoverImage, getUserChannelProfile, getWatchHistory} = require("../controllers/user.controller")
//const registerUser = require("../controllers/user.controller")
const router = Router()
const upload = require("../middlewares/multer")
const verifyjwt = require("../middlewares/auth.middleware")


router.route("/register").post(upload.fields([{
    name : 'avatar',
    maxCount : 1
},{
    name : 'coverImage',
    maxCount : 1
}]),registerUser)

router.route("/login").post(loginUser)
router.route("/logout").post(verifyjwt,logout)
router.route("/refreshToken").post(refreshAccessToken)
router.route("/updatepassword").post(verifyjwt,changeCurrentPassword)
router.route("/getcurrentuser").get(verifyjwt,getCurrentUser)
router.route("/updateuserdetails").patch(verifyjwt,updateAccountDetails)
router.route("/updateavatar").patch(verifyjwt,upload.single("avatar"),updateUserAvatar)
router.route("/updatecoverImage").patch(verifyjwt, upload.single("CoverImage"),updateUserCoverImage)
router.route("/:username/getuserchannelprofile").get(verifyjwt,getUserChannelProfile)
router.route("/getwatchhistory").get(verifyjwt,getWatchHistory)

module.exports = router
