const mongoose = require("mongoose")
const ApiError = require("../utils/ApiError")
const ApiResponse = require("../utils/ApiResponse")
const asyncHandler = require("../utils/asyncHandler")
const User = require("../models/user.model")
const Tweets = require("../models/tweets.model")
const uploadOnCloudinary = require("../utils/cloudinary")
const cloudinary = require("cloudinary")

const createTweet = asyncHandler(async(req,res)=>{

    const {content} = req.body
    if(!content) throw new ApiError(400,"Please enter the content for Tweets,Content for Tweet Required!!!")
  

    const coverLocalPath = req.file?.path
    let coverUrl = ""
        
    if(coverLocalPath){
        coverUrl = await uploadOnCloudinary(coverLocalPath)
       if(!coverUrl) throw new ApiError(500,"Internal server error!!!,error in uploading on Cloudinary")
    }


    const tweet = await Tweets.create({owner : req.user._id,content : content,coverPhoto : coverUrl?.url,coverPhotoId : coverUrl?.public_id})        
    if(!tweet) throw new ApiError(500,"Internal server Error!!!,Error in tweet creation")

        return res.status(201).json(new ApiResponse(201,tweet,"New Tweet created successFully"))

 })


const getUserTweets = asyncHandler(async(req,res)=>{
         const tweets = await User.aggregate([
            {
                $match : {
                    _id : new mongoose.Types.ObjectId(req.user._id)
                }
            },
            {
                 $lookup : {
                    from : "tweets",
                    localField : "_id",
                    foreignField : "owner",
                    as : "tweets",
                    pipeline : [
                             {
                                $lookup : {
                                       from : "users",
                                       localField : "owner",
                                       foreignField : "_id",
                                       as : "users"
                                }
                             },
                             {
                                $project : {
                                    "content" :1,
                                    "coverPhoto" :1,
                                 "users.username" :1,
                                 "users.avatar" : 1
                                }
                             }
                    ]
                 }
            },
          
         ])


         if(!tweets?.length) throw new ApiError(404,"No tweets found")

            return res.status(200).json(new ApiResponse(200,tweets[0],"all tweets fetched successfully"))
})


const updateTweet = asyncHandler(async(req,res)=>{
      const {tweetId} = req.params

      const tweet = await Tweets.findById(tweetId)
      if(!tweet) throw new ApiError(404,"No tweet found!!!")
      
        if(!tweet.owner.equals(req.user._id)) throw new ApiError(401,"unAuthorized!!!,only tweet's owner are allowed to update")
       
    const {content} = req.body
    if(content)  tweet.content = content

    const coverlocalpath = req.file?.path
    if(coverlocalpath){
         const oldid = tweet.coverPhotoId
          const coverurl = await uploadOnCloudinary(coverlocalpath)    
          if(!coverurl) throw new  ApiError(500,"Internal server Error!!!,error in uploading image on cloudinary")
           
        tweet.coverPhoto = coverurl.url
        tweet.coverPhotoId = coverurl.public_id

        await cloudinary.uploader.destroy(oldid,{resource_type : "image"})
     }

     await tweet.save({validateBeforeSave : false})
 
       return res.status(200).json(new ApiResponse(200,tweet,"Tweet updated successfully"))
})

const deleteTweet = asyncHandler(async(req,res)=>{
    
    const {tweetId} = req.params
    
   const tweet = await Tweets.findById(tweetId)
   if(!tweet) throw new ApiError(404,"No tweet found ")
  
    if(tweet.coverPhoto){
        const oldid = tweet.coverPhotoId
        await cloudinary.uploader.destroy(oldid,{resource_type : "image"})
    }
    await Tweets.findByIdAndDelete(tweetId)

    return res.status(200).json(new ApiResponse(200,{},"Tweet deleted Successfully"))
})

module.exports = {createTweet,getUserTweets,updateTweet,deleteTweet}