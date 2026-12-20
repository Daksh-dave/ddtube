const { createPlaylist, getUserPlaylists, getPlaylistById, removeVideoFromPlaylist, deletePlaylist, updatePlaylist,addVideoToPlaylist } = require("../controllers/playlist.controller")
const verifyJwt = require("../middlewares/auth.middleware")
const Router = require("express").Router
const router = Router()

router.route("/createplaylist").post(verifyJwt,createPlaylist)
router.route("/:userId/getuserplaylists").get(verifyJwt,getUserPlaylists)
router.route("/:playlistId/getplaylistbyid").get(verifyJwt,getPlaylistById)
router.route("/:playlistId/:videoId/addvideoinplaylist").post(verifyJwt,addVideoToPlaylist)
router.route("/:playlistId/:videoId/deletevideofromplaylist").post(verifyJwt,removeVideoFromPlaylist)
router.route("/:playlistId/deleteplaylist").delete(verifyJwt,deletePlaylist)
router.route("/:playlistId/updateplaylist").patch(verifyJwt,updatePlaylist)

module.exports = router