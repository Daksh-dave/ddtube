const mongoose = require("mongoose")
// const Video = require("../models/video.model")
// const Subscriptions = require("../models/subscriptions.model")
// const Likes = require("../models/likes.model")
const asyncHandler = require("../utils/asyncHandler")
const ApiError = require("../utils/ApiError")
const ApiResponse = require("../utils/ApiResponse")
const User = require("../models/user.model")

const getChannelStats = asyncHandler(async(req,res)=>{
   
    const {sortType,sortBy} = req.params
    const allowedSortField = ["view","title","createdAt"]

    const finalSortBy = allowedSortField.includes(sortBy) ? sortBy : "createdAt"
    const finalSortType = sortType === "asc"  ? 1 : -1 

   const dashboard = await User.aggregate([
    {
        $match : {
            _id : new mongoose.Types.ObjectId(req.user._id)
        }
    },
    {  
      $lookup : {
        from : "videos",
        localField : "_id",
        foreignField : "owner",
        as : "ownedvideo",
        pipeline : [
            {
                $lookup : {
                    from : "likes",
                    localField : "_id",
                    foreignField : "video",
                    as : "likedvideo"
                }
            },
              {
        $sort : {
            [finalSortBy] : finalSortType
        }
    }
    ,
            {
                $lookup : {
                    from : "comments",
                    localField : "_id",
                    foreignField : "video",
                    as : "videocomments",
                    pipeline : [
                        {
                            $lookup : {
                                from : "likes",
                                localField : "_id",
                                foreignField : "comment",
                                as : "likedcomment",
                            }
                        }
                    ]
                }
            }
        ]
      }
    },
    {
      $lookup : {
        from : "tweets",
        localField : "_id",
        foreignField : "owner",
        as : "ownedtweets",
        pipeline : [
            {
                $lookup : {
                    from : "likes",
                    localField : "_id",
                    foreignField : "tweet",
                    as : "likedtweet"
                }
            }
        ]
      }  
    },
    {
        $lookup : {
            from : "subscriptions",
            localField : "_id",
            foreignField : "channel",
            as : "subscribers"
        }
    },
    {
       $project : {
        username : 1,
        email : 1,
        avatar : 1,
        coverImage : 1,
                  totalSubscribers : {
                    $size : "$subscribers"
                  },
            totalVideos : {
                $size : "$ownedvideo"
            },
            totalPublishedVideo : {
                $sum : {
                    $map : {
                            input : "$ownedvideo",
                            as : "video",
                            in : {
                                $cond : ["$$video.isPublished",1,0]    
                    }
                }
                }
            },
            totalview : {
                $sum : {
                    $map : {
                            input : "$ownedvideo",
                            as : "video",
                            in : "$$video.view"    
                    }
                }
            },
            totalLikedVideo : {
                $sum  : {
                    $map : {
                        input : "$ownedvideo",
                        as : "video",
                       in : {
                        $size : "$$video.likedvideo"
                       }
                    }
                }
            },
            totalComment : {
                $sum : {
                    $map : {
                        input : "$ownedvideo",
                        as : "video",
                        in : {
                            $size : "$$video.videocomments"
                        }
                    }
                }
            },
            totalCommentLikes : {
                $sum : {
                    $map : {
                        input : "$ownedvideo",
                        as : "video",
                        in : {
                            $sum : {
                                $map : {
                                    input : "$$video.videocomments",
                                    as : "comment",
                                    in : {
                                        $size : "$$comment.likedcomment"
                                    }
                                }
                            }
                        }
                    }
                }
            },
            totalTweets : {
               $size : "$ownedtweets"
            },
            totalLikedTweets : {
                $sum : {
                    $map : {
                        input : "$ownedtweets",
                        as : "tweet",
                        in : {
                            $size : "$$tweet.likedtweet"
                        }
                    }
                }
            },
           
         }
      },
      {
    $project: {
        username : 1,
        email : 1,
        avatar : 1,
        coverImage : 1,
        totalSubscribers: 1,
        totalVideos: 1,
        totalPublishedVideo: 1,
        totalview: 1,
        totalLikedVideo: 1,
        totalComment: 1,
        totalCommentLikes: 1,
        totalTweets: 1,
        totalLikedTweets: 1,
    
        averageViewPerVideo: {
            $cond: [
                {$eq: ["$totalVideos", 0]},
                0,
                {$divide: ["$totalview", "$totalVideos"]}
            ]
        },
        averageLikesPerVideo: {
            $cond: [
                {$eq: ["$totalVideos", 0]},
                0,
                {$divide: ["$totalLikedVideo", "$totalVideos"]}
            ]
        },
         totalLikes : {
                $add : [
                    "$totalLikedVideo",
                    "$totalLikedTweets",
                    "$totalCommentLikes"
                ]
            }
    }
}
   ]) 
   
   if(!dashboard.length) throw new ApiError(404,"DashBoard does not exists")
    
    return  res.status(200).json(new ApiResponse(200,dashboard[0],"Dashboard fetched successfully"))
})


const getChannelVideos = asyncHandler(async(req,res)=>{
        const {page,limit} = req.query

        const aggregate = User.aggregate([
            {
                $match : {
                    _id : new mongoose.Types.ObjectId(req.user._id)
                }
            },
            {
                $lookup : {
                    from : "videos",
                    localField : "_id",
                    foreignField : "owner",
                    as : "videos"
                }
            },
            {
                $project : {
                   "videos.thumbnail" : 1,
                   "videos.video" : 1,
                    "videos.title" : 1,
                    "videos.description" : 1,
                    "videos.createdAt" : 1,
                    "videos.duration" : 1,
                    "videos.view" : 1,
                     "videos.isPublished":1
                }
            },{
                $unwind : "$videos"
            }
        ])

         const options = {
            page : Number(page) || 1,
            limit : Number(limit) || 10
         }

        const videos = await User.aggregatePaginate(aggregate,options)

        if(!videos?.docs?.length) throw new ApiError(404,"No videos Found")
         
    return res.status(200).json(new ApiResponse(200,videos,"All Videos owned by channel Fetch SuccessFully"))
})


module.exports = {getChannelStats,getChannelVideos}