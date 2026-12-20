const User = require("../models/user.model")
const Video = require("../models/video.model")
const mongoose = require("mongoose")
const asyncHandler =  require("../utils/asyncHandler")
const uploadOnCloudinary = require("../utils/cloudinary")
const ApiError = require("../utils/ApiError")
const ApiResponse = require("../utils/ApiResponse")
const jwt = require("jsonwebtoken")
const cloudinary = require("cloudinary")

const getOptionalUserId = (req) => {
    try {
        const token = req.cookies?.AccessToken || req.header("Authorization")?.replace("Bearer ", "")
        if (!token) return null
        const decoded = jwt.verify(token, process.env.ACCESS_TOKEN_SECRECT)
        return decoded?._id || null
    } catch {
        return null
    }
}



const getAllVideos =  asyncHandler(async(req,res)=>{
        
    const {limit,page,query,sortBy = "createdAt",sortType,userId} = req.query
    

    const match = {}

        if(userId){
            match.owner = new  mongoose.Types.ObjectId(userId)
        }

        if(query){
           match.$or = [
              { title : { $regex : query,$options : "i"}},
              { description : {$regex : query ,$options : "i"}}
     ]
    }
    // this code means  match the pattern same as query and options show "i" any pattern that  is  similarly without any tension of case sensitive problem

 /*     | Option | Meaning                             | Example                   |
 | ------ | ----------------------------------- | ------------------------- |
 | `i`    | Case-insensitive                    | `React` matches `react`   |
 | `m`    | Multiline                           | `^` and `$` work per line |
 | `s`    | Dot matches newline                 | `.` can match `\n`        |
 | `x`    | Ignore whitespace/comments in regex | Useful for complex regex  |
 */

    const videos = Video.aggregate([
        {
            $match : match
        },
        {
            $lookup : {
                from : "users",
                localField : "owner",
                foreignField : "_id",
                as : "owner",
                pipeline : [
                    {
                        $project : {
                            fullName : 1,
                            username : 1,
                            avatar : 1
                        }
                    }
                ]
            }
        },
        {
            $addFields : {
                owner : { $first : "$owner" }
            }
        },
        {
            $sort : { [sortBy] : Number(sortType) || -1 }
        }
    ])

    const options = {
        page : Number(page) || 1,
        limit : Number(limit) || 10,
    }

     const  videores = await Video.aggregatePaginate(videos,options)

     if(!videores?.docs?.length) throw new ApiError(404,"no Video with given query exists")
    
     return res.status(200).json(new ApiResponse(200,videores,"All video fetched succcessfully"))
})

const  publishAVideo = asyncHandler(async(req,res)=>{
    
    const {title,description} = req.body
    if([title,description].some((fields)=>fields?.trim()==="")) throw new ApiError(400,"Title and Description Required!!!") 

        const videolocalpath = req.files?.video?.[0]?.path
        if(!videolocalpath)  throw new ApiError(400,"Video File is  required")
        
        const thumbnaillocalpath = req.files?.thumbnail?.[0]?.path
        if(!thumbnaillocalpath) throw new ApiError(400,"Thumbnail for Video is required")
      
        const videourl = await uploadOnCloudinary(videolocalpath)
        const thumbnailurl = await uploadOnCloudinary(thumbnaillocalpath)

    if(!videourl) throw new ApiError(500,"Internal Server Error !!! , Error in uploading video on cloudinary")
     if(!thumbnailurl) throw new ApiError(500,"Internal Server Error !!! , Error in uploading ThumbNail on cloudinary")
    
        

  const video =  await Video.create({video : videourl.url,videoPublicId : videourl.public_id,thumbnail : thumbnailurl.url,thumbnailPublicId : thumbnailurl.public_id,title : title,description : description,duration : videourl.duration,view : 0,isPublished: true,owner : req.user._id}) 
  if(!video) throw new ApiError(500,"Internal server error !!!,Error in creating video")

return res.status(201).json(new ApiResponse(201,video,"New Video created successFully"))

 })


 const getVideoById = asyncHandler(async(req,res)=>{

    const { videoId } = req.params
    if (!mongoose.Types.ObjectId.isValid(videoId)) {
        throw new ApiError(400, "Invalid video ID")
    }

    const viewerId = getOptionalUserId(req)
    const viewerObjectId = viewerId && mongoose.Types.ObjectId.isValid(viewerId)
        ? new mongoose.Types.ObjectId(viewerId)
        : null

    const videos = await Video.aggregate([
        {
            $match : {
                _id : new mongoose.Types.ObjectId(videoId)
            }
        },
        {
            $lookup : {
                from : "users",
                localField : "owner",
                foreignField : "_id",
                as : "owner",
                pipeline : [
                    {
                        $lookup : {
                            from : "subscriptions",
                            localField : "_id",
                            foreignField : "channel",
                            as : "subscribers"
                        }
                    },
                    {
                        $addFields : {
                            subscribersCount : { $size : "$subscribers" },
                            isSubscribed : viewerObjectId
                                ? { $in : [viewerObjectId, "$subscribers.subscriber"] }
                                : false
                        }
                    },
                    {
                        $project : {
                            fullName : 1,
                            username : 1,
                            avatar : 1,
                            subscribersCount : 1,
                            isSubscribed : 1
                        }
                    }
                ]
            }
        },
        {
            $lookup : {
                from : "likes",
                localField : "_id",
                foreignField : "video",
                as : "videoLikes"
            }
        },
        {
            $addFields : {
                owner : { $first : "$owner" },
                likes : { $size : "$videoLikes" },
                isLiked : viewerObjectId
                    ? { $in : [viewerObjectId, "$videoLikes.likedBy"] }
                    : false
            }
        },
        {
            $addFields : {
                isSubscribed : { $ifNull : ["$owner.isSubscribed", false] }
            }
        },
        {
            $project : {
                videoLikes : 0
            }
        }
    ])

    if(!videos?.length) throw new ApiError(404,"Video not found")

    return res.status(200).json(new ApiResponse(200,videos[0],"Video fetched successfully"))
 })

const updateVideo =  asyncHandler(async(req,res)=>{
    
    const {videoId} = req.params
    
    const video = await Video.findById(videoId)
    if(!video) throw new ApiError(404,"Video Not Found")
 
 if(!video.owner.equals(req.user._id)) {
    throw new ApiError(403, "Forbidden!!!, you are not allowed to modify this video")
}

    const {title,description} = req.body
     
    if(title){
        video.title = title
    }

    if(description){
        video.description = description
    }
    
    const  oldthumbnailPublicId = video.thumbnailPublicId

    const thumbnaillocalpath = req.file?.path
    let thumbnailurl = "" ;
   
    if(thumbnaillocalpath){
              thumbnailurl=await uploadOnCloudinary(thumbnaillocalpath)
              if(!thumbnailurl) throw  new ApiError(500,"Internal Server Error!!!,Error in uploadin thumbnail url on cloudinary")
             video.thumbnail = thumbnailurl.url 
            video.thumbnailPublicId = thumbnailurl.public_id 
        
            await cloudinary.uploader.destroy(oldthumbnailPublicId,{resource_type : "image"})
          }

   await video.save({validateBeforeSave : false})

    return res.status(200).json(new ApiResponse(200,video,"Video details updated successfully"))        
})

const deleteVideo = asyncHandler(async(req,res)=>{
    
    const { videoId } = req.params
    
     const video  = await Video.findById(videoId)
     if(!video) throw new ApiError(404,"No video with given videoid found")
     
        if(!video.owner.equals(req.user._id)) throw  new ApiError(403,"Forbidden!!!, you are not allowed to delete video")

    

     await cloudinary.uploader.destroy(video.thumbnailPublicId,{resource_type : "image"})

            //   to check handle  the failure on cloudinary  if (thumbnailDelete.result !== "ok") {
            //     throw new ApiError(500, "Failed to delete thumbnail from Cloudinary"
            // }

    await cloudinary.uploader.destroy(video.videoPublicId,{resource_type : "video"})    
    
    await Video.findOneAndDelete({_id:videoId})

    return res.status(200).json(new ApiResponse(200,{},"Video deleted successfully"))
})

 
const togglePublishStatus = asyncHandler(async(req,res)=>{
    
    const {videoId} =  req.params

    const video = await Video.findById(videoId)
    if(!video) throw new ApiError(404,"Video not Found")
   
        if(!video.owner.equals(req.user._id)) {
    throw new ApiError(403, "Forbidden!!!, you are not allowed to modify this video")
}
        
   video.isPublished = !(video.isPublished)
   await video.save({validateBeforeSave : false})
  return res.status(200).json(new ApiResponse(200,video,"Publish status is toggled successfully"))
}) 






// const getAllvideos = asyncHandler(async(req,res)=>{
     
// const{sortBy,sortType,query,userId} = req.query
     
// const page = Number(req.query.page) || 1
// const limit = Number(req.query.limit) || 10

//   const match = {}

//   if(userId){
//        match.owner = new mongoose.Types.ObjectId(userId)
//   }

//   if(query){
//     match.$or = [
//         {title :{ $regex : query,$options : "i"}},
//         {description : {$regex : query,$options : "i"}}
//     ]
//   }

//     const videos =  await Video.aggregate([
//         {
//         $match : match
//       },
//       {
//         $sort : {
//             [sortBy] : Number(sortType) || -1
//         }
//       },
//       {
//         $skip : (page-1)*limit
//       },
//       {
//         $limit : limit
//       }
//     ])

//     if(!videos?.length) throw new  ApiError(404,"No  Videos found")

//   return res.status(200).json(new ApiResponse(200,videos,"Video fetched successfully")) 
    
// })



module.exports = {getAllVideos,publishAVideo,getVideoById,updateVideo,deleteVideo,togglePublishStatus}