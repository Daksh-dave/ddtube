const mongoose = require("mongoose")
const ApiError = require("../utils/ApiError")
const ApiResponse = require("../utils/ApiResponse")
const asyncHandler = require("../utils/asyncHandler")
const Likes = require("../models/likes.model")
const Video = require("../models/video.model")
const Tweets = require("../models/tweets.model")
const Comment = require("../models/comment.model")
const User = require("../models/user.model")


const toggleVideoLike = asyncHandler(async(req,res)=>{

     const {videoId} = req.params
    
     const video = await Video.findById(videoId)
     if(!video) throw new ApiError(404,"NO Video Found")
    
        const Like = await Likes.findOne({$and : [{video : videoId },{likedBy : req.user._id} ] })
       
        if(!Like){
            const like = await Likes.create({video : videoId,likedBy : req.user._id})
            if(!like) throw new ApiError(500,"Internal Server Error!!!,Error like creation")
        }
    else  await Like.deleteOne()
    return res.status(200).json(new ApiResponse(200,{},"Like toggle successfully"))

})

const toggleTweetLike = asyncHandler(async(req,res)=>{
    const {tweetsId} = req.params
    
    const tweet = await Tweets.findById(tweetsId)
    if(!tweet) throw new ApiError(404,"Tweet does Not Exist")
   
        const liketweet = await Likes.findOne({$and : [{tweet : tweetsId},{likedBy : req.user._id}]})
        if(!liketweet){
            const like = await Likes.create({tweet : tweetsId,likedBy : req.user._id})
            if(!like) throw new ApiError(500,"Internal server Error!!!,Error in liking the  tweet")
        }
       else await liketweet.deleteOne()
    
       return res.status(200).json(new ApiResponse(200,{},"Like of tweet Toggle Successfully"))
 })

const toggleCommentLike = asyncHandler(async(req,res)=>{
    
    const {commentId} = req.params
    
    const comment = await Comment.findById(commentId)
    if(!comment) throw new ApiError(404,"Comment does not Exist")
     
    const likecomment = await Likes.findOne({$and : [{comment : commentId},{likedBy : req.user._id}]})
 
    if(!likecomment){
        const like =  await Likes.create({comment : commentId,likedBy : req.user._id})
        if(!like) throw new ApiError(500,"Internal server error!!!,Error in like")
    }
  else await likecomment.deleteOne()  
  
  return res.status(200).json(new ApiResponse(200,{},"Comment like Toggle Successfully"))
})


const getLikedVideos = asyncHandler(async(req,res)=>{
    
    const {page,limit}= req.query
    
    const aggregate = User.aggregate([
        {
            $match : {
                _id : new mongoose.Types.ObjectId(req.user._id)
            }
        },
        {
            $lookup : {
                from : "likes",
               localField : "_id",
               foreignField : "likedBy",
               as : "likedoc",
               pipeline : [
                {
                    $lookup : {
                        from : "videos",
                        localField : "video",
                        foreignField : "_id",
                        as : "likedvideo"
                    }
                },
                {
                    $project : {
                        "likedvideo.thumbnail" : 1,
                        "likedvideo.video" : 1,
                        "likedvideo.title" : 1,
                        "likedvideo.description" : 1,
                    }
                },
                {
                    $unwind : "$likedvideo"
                }
               ]
            }
        },
        {
            $unwind : "$likedoc"
        },
        {
    $project: {
    "likedoc.likedvideo.thumbnail" : 1,
    "likedoc.likedvideo.video" : 1,
    "likedoc.likedvideo.title" : 1,
    "likedoc.likedvideo.description" : 1
    }
  } ])

   
    const options = {
        page : Number(page) || 1,
        limit : Number(limit) || 10
    }
 
    const likedVideos = await User.aggregatePaginate(aggregate,options)

    if(!likedVideos?.docs?.length) throw new ApiError(404,"No Liked Video found")
        
return res.status(200).json(new ApiResponse(200,likedVideos ,"All Liked Videos fetched successfully"))
})


module.exports = {toggleVideoLike,toggleTweetLike,toggleCommentLike,getLikedVideos}