const express = require('express')
const app = express()
const cors = require('cors');
const cookieParser = require('cookie-parser')
const ApiError = require('./utils/ApiError')

const allowedOrigins = (process.env.CORS_ORIGIN || "http://localhost:5173")
    .split(",")
    .map((origin) => origin.trim())
    .filter(Boolean)

// use for configure the middle ware
app.use(cors({
    origin : (origin, callback) => {
        if (!origin || allowedOrigins.includes("*") || allowedOrigins.includes(origin)) {
            return callback(null, true)
        }
        return callback(new ApiError(403, `CORS blocked for origin: ${origin}`))
    },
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

app.use((err, req, res, next) => {
    const statusCode = err?.statusCode || (err?.name === "MulterError" ? 400 : 500)
    const message = err?.message || "Internal Server Error"
    return res.status(statusCode).json({
        success : false,
        statusCode,
        message,
        errors : err?.errors || []
    })
})

module.exports = app