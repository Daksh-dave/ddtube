const mongoose = require("mongoose")
const ApiError = require("../utils/ApiError")
const ApiResponse = require("../utils/ApiResponse")
const asyncHandler = require("../utils/asyncHandler")
const Playlist = require("../models/playlist.model")
const User = require("../models/user.model")
const Video = require("../models/video.model")

const createPlaylist = asyncHandler(async(req,res)=>{
    
    const { name,description} = req.body

    if([name,description].some((field)=>field?.trim()==="")){
         throw new ApiError(400,"Name and Description is required!!!")
    }

    const playlist = await Playlist.create({name : name,description : description,owner : req.user._id})
    
    if(!playlist) throw new ApiError(500,"Internal server Error!!,Error in playlist creation")

        return res.status(201).json(new ApiResponse(201,playlist,"New Playlist created Successfully"))
})

const getUserPlaylists = asyncHandler(async(req,res)=>{
   
    const {userId} = req.params
    
    const user = await User.findById(userId)
    if(!user) throw new ApiError(404,"No User Found")
    
     const playlists = await User.aggregate([
        {
           $match : {
            _id : new mongoose.Types.ObjectId(user._id)
           }
        },
        {
            $lookup : {
                from : "playlists",
                localField : "_id",
                foreignField : "owner",
                as : "playlists",
                pipeline : [
                    {
                        $lookup : {
                            from : "users",
                            localField : "owner",
                            foreignField : "_id",
                            as : "owner"                  
                        }
                    },
                    {
                        $project : {
                            "owner.username" :1,
                            "owner.avatar" : 1
                        }
                    }
                ]
            }
        }
    ]) 
    
    if(!playlists?.length || !playlists[0]?.playlists?.length) throw new ApiError(404,"Internal server Error!!!,Error in Fetching the playlist") 
  
        return res.status(200).json(new ApiResponse(200,playlists[0],"Playlists Fetched SuccessFully"))
        
})


const  getPlaylistById = asyncHandler(async(req,res)=>{
    
    const {playlistId} = req.params
    
    const  playlist = await Playlist.aggregate([
        {
            $match : {
                _id : new mongoose.Types.ObjectId(playlistId)
            }
        },
        {
            $lookup : {
                from  : "videos",
                localField : "videos",
                foreignField : "_id",
                as : "Videos",
            }
        }
    ])
    
    if(!playlist?.length) throw new ApiError(404,"No Playlist  Found")
    
  return res.status(200).json(new ApiResponse(200,playlist[0],"Playlist fetched SuccessFully"))
})


const addVideoToPlaylist =  asyncHandler(async(req,res)=>{
    const {playlistId,videoId} = req.params
     
    const playlist = await Playlist.findById(playlistId)
    if(!playlist) throw new ApiError(404,"No Playlist Found") 

  if(!playlist.owner.equals(req.user._id)) throw new ApiError(403,"Only Owner are allowed to add video in Playlist")

     const video =  await Video.findById(videoId)
     if(!video) throw new ApiError(404,"Video Does Not Exist") 
        
    if(playlist.videos.find((video)=> video.toString() === videoId)) throw new ApiError(400,"Video already Exist in Playlist")

   playlist.videos.push(videoId)
   await playlist.save({validateBeforeSave : false})

    return res.status(200).json(new ApiResponse(200,playlist,"Video SuccessFully Added in Playlist"))
})

const removeVideoFromPlaylist = asyncHandler(async(req,res)=>{
     
    const {videoId,playlistId} = req.params
     
    const playlist = await Playlist.findById(playlistId)
    if(!playlist) throw new ApiError(404,"No Playlist Found")
    
      if(!playlist.owner.equals(req.user._id)) throw new ApiError(403,"Not Authorized to delete the video")
       
        const video = await Video.findById(videoId)
        if(!video) throw new ApiError(404,"Video Not Found")
            
    const index = playlist.videos.findIndex(
        (video)=>video.toString() === videoId
    )        

    if(index<0) throw new ApiError(404,"Video Does not exist in playlist")
    playlist.videos.splice(index,1)

    await playlist.save({validateBeforeSave:false})


    return res.status(200).json(new ApiResponse(200,playlist,"Video Removed from playlist  successfully"))
})

const deletePlaylist = asyncHandler(async(req,res)=>{
    const {playlistId}=req.params
    const playlist = await Playlist.findById(playlistId)
    if(!playlist) throw new ApiError(404,"Playlist does not exist")
     
     if(!playlist.owner.equals(req.user._id)) throw new ApiError(403,"Not authorized to delete the playlist")
    
        await Playlist.findByIdAndDelete(playlistId)

        return res.status(200).json(new ApiResponse(200,{},"Playlist Deleted SuccessFully"))

})


const updatePlaylist = asyncHandler(async(req,res)=>{
    
    const {playlistId}=req.params
    
    const playlist = await Playlist.findById(playlistId)
    if(!playlist) throw new ApiError(404,"Playlist does not exist")
     
     if(!playlist.owner.equals(req.user._id)) throw new ApiError(403,"Not authorized to Update the playlist")
    
      const {name,description} = req.body
      
      if(name) playlist.name=name
      if(description) playlist.description=description

      await playlist.save()

      return res.status(200).json(new ApiResponse(200,playlist,"Playlist Updated SuccessFully"))

})

module.exports = {removeVideoFromPlaylist,createPlaylist,getUserPlaylists,getPlaylistById,addVideoToPlaylist,deletePlaylist,updatePlaylist}