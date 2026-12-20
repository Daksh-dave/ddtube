const  asyncHandler = require("../utils/asyncHandler")
const ApiError= require("../utils/ApiError")
const ApiResponse= require("../utils/ApiResponse")
const Comment = require("../models/comment.model")
const mongoose = require("mongoose")
const Video = require("../models/video.model")
const User = require("../models/user.model")


const getVideoComments = asyncHandler(async(req,res)=>{
    
     const {videoId} = req.params
     const {page,limit}= req.query

     const video = await Video.findById(videoId)
     if(!video) throw new ApiError(404,"Video not Found")

    const aggregate = Video.aggregate([
        {
            $match : {
              _id : new mongoose.Types.ObjectId(videoId)
            }
        },
        {
            $lookup : {
                from : "comments",
                localField : "_id",
                foreignField : "video",
                as  : "comment",
                pipeline : [
                {
                    $lookup : {
                        from : "users",
                        localField : "owner",
                        foreignField : "_id",
                        as  : "commentowner"
                    }
                },
                {
                    $project : {
                        "content" : 1,
                        "commentowner.username" : 1,
                        "commentowner.avatar" : 1
                    }
                }]
               } 
            },
            {
                $unwind : "$comment"
            }
          ])    


          const options = {
            page : Number(page) || 1,
            limit : Number(limit) || 10
          }

          const comments = await Video.aggregatePaginate(aggregate,options)

          if(!comments?.docs?.length) throw new ApiError(404,"Comments does not exist")
             
          return res.status(200).json(new ApiResponse(200,comments,"Comments fetched successfully"))  

    })


 const addComment = asyncHandler(async(req,res)=>{
         
        const {videoId} = req.params
         
        const video = await Video.findById(videoId)
        if(!video) throw new ApiError(404,"Video Does Not Exist")
       
      const {content} = req.body
      if(!content) throw new ApiError(400,"Content is Required!!!")
      

      const comment = await Comment.create({content : content,video : videoId,owner : req.user._id})
      if(!comment) throw new ApiError(500,"Internal server Error!!!,Error in creating comment")

      return  res.status(201).json(new ApiResponse(201,comment,"Commment added Successfully"))
})

const updateComment = asyncHandler(async(req,res)=>{
    const {commentId} = req.params

    const {content} = req.body
    if(!content || content?.trim()==="") throw new ApiError(400,"Content  is required for updating the comment")
   
     const comment = await Comment.findById(commentId)  
     if(!comment) throw new ApiError(404,"Comment  does not exist")
        
  if(!comment.owner.equals(req.user._id)) throw new ApiError(403,"unAuthorized to update the comment")

      comment.content = content;
      await comment.save({validateBeforeSave : false})

    return res.status(200).json(new ApiResponse(200,comment,"Comment Updated SuccessFully"))
})



const deleteComment = asyncHandler(async(req,res)=>{
    const {commentId} = req.params
   
     const comment = await Comment.findById(commentId)  
     if(!comment) throw new ApiError(404,"Comment  does not exist")
        
  if(!comment.owner.equals(req.user._id)) throw new ApiError(403,"unAuthorized to Delete the comment")

    await comment.deleteOne()
    return res.status(200).json(new ApiResponse(200,{},"Comment Deleted SuccessFully"))
})


module.exports = {getVideoComments,addComment,updateComment,deleteComment}