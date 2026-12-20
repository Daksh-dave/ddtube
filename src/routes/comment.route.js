const { getVideoComments, addComment, updateComment, deleteComment } = require("../controllers/comment.controller")
const verifyJwt = require("../middlewares/auth.middleware")
const Router = require("express").Router
const router = Router()


router.route("/:videoId/getallcomments").get(verifyJwt,getVideoComments)
router.route("/:videoId/addcomment").post(verifyJwt,addComment)
router.route("/:commentId/updatecomment").patch(verifyJwt,updateComment)
router.route("/:commentId/deletecomment").delete(verifyJwt,deleteComment)

module.exports = router