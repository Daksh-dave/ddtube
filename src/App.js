const express = require('express')
const app = express()
const cors = require('cors');
const cookieParser = require('cookie-parser')

// use for configure the middle ware
app.use(cors({
    origin : process.env.CORS_ORIGIN,
    credentials : true
}))

app.use(express.json({limit : '16kb'}))
app.use(express.urlencoded({extended : true,limit : '16kb'}))
app.use(express.static("public"))
app.use(cookieParser())

// routes 

// routes middleware // backend APi : http://localhost:9000/api/v1/users/register
// but if user this api directly in browser will not work bcz it will request get operation but we have define post operation on this url so give us error

const userRoutes = require("./routes/user.routes")
app.use("/api/v1/users",userRoutes)

const videoRoutes = require("./routes/video.routes")
app.use("/api/v1/videos",videoRoutes)

const subscriptionRoutes = require("./routes/subscriptions.routes")
app.use("/api/v1/subscriptions",subscriptionRoutes)

const tweetsRoutes = require("./routes/tweets.routes")
app.use("/api/v1/tweets",tweetsRoutes)

const playlistsRoutes = require("./routes/playlist.route")
app.use("/api/v1/playlists",playlistsRoutes)

const commentRoutes = require("./routes/comment.route")
app.use("/api/v1/comments",commentRoutes)

const likeRoutes = require("./routes/like.route")
app.use("/api/v1/likes",likeRoutes)

const dashboardRoutes = require("./routes/dashboard.route")
app.use("/api/v1/dashboard",dashboardRoutes)

const healthCheckRoutes = require("./routes/health.route")
app.use("/api/v1/healthcheck",healthCheckRoutes)

app.get('/',(req,res)=> res.send("Hello DD"))
module.exports = app