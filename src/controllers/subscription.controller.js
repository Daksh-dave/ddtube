const mongoose = require("mongoose")
const ApiError = require("../utils/ApiError")
const ApiResponse = require("../utils/ApiResponse")
const asyncHandler = require("../utils/asyncHandler")
const Subscriptions = require("../models/subscriptions.model")
const User = require("../models/user.model")


 /**********************  ToggleSubscriptions ***************************/
const toggleSubscription = asyncHandler(async(req,res)=>{
    const{channelId} = req.params
    const subscriberId = req.user._id
    
    const channel = await User.findById(channelId)
    if(!channel) throw new ApiError(404,"No channel found")

   let subscriptions = await Subscriptions.findOne({$and : [{channel : channelId},{subscriber : subscriberId}]}) 

   if(subscriptions) await Subscriptions.findByIdAndDelete(subscriptions._id)
    else subscriptions = await Subscriptions.create({channel : channelId,subscriber: subscriberId})

      return res.status(200).json(new ApiResponse(200,{},"Subscription toggle successfully"))
}) 

/************************** Get-channel-Subscriber ************************************/

const getchannelsubscriber = asyncHandler(async(req,res)=>{
     
    const { channelId } = req.params

    const channelSubcribers = await User.aggregate([
        {
         $match : {
            _id : new mongoose.Types.ObjectId(channelId)
             }
     },
       {
        $lookup : {
            from : "subscriptions",
            localField : "_id",
            foreignField : "channel",
            as : "subscriptions",
            pipeline : [
                {
                    $lookup : {
                        from : "users",
                        localField : "subscriber",
                        foreignField : "_id",
                        as : "subscribed",
                    }
                },
                { 
                    $project : {
                        "subscribed.username" : 1,
                        "subscribed.email" :1
                    }
                }
            ]
        }
       },
       {
        $project : {
            username :1,
            email  : 1,
            "subscriptions.subscribed.username" :1,
            "subscriptions.subscribed.email" : 1
        }
       }
])
  
if(!channelSubcribers?.length) throw new ApiError(404,"No channel or channel's Subcriber found")
   
    return res.status(200).json(new ApiResponse(200,channelSubcribers[0],"Channel's subscibers ferched successfully"))

 })





const getSubscribedchannel = asyncHandler(async(req,res)=>{
     
    const subscribedId = req.user._id

    const subscribedChannel  = await User.aggregate([
        {
            $match : {
                _id : new mongoose.Types.ObjectId(subscribedId)
            }
        },
         {
         $lookup : {
           
            from : "subscriptions",
            localField : "_id",
            foreignField : 'subscriber',
            as : "subscribed",
            pipeline : [
                {
                    $lookup : {
                        from : "users",
                        localField : "channel",
                        foreignField : "_id",
                        as : "channel"
                    },
                },
                  {
                        $project : {
                            "channel.username" : 1,
                            "channel.fullName" : 1 
                        }
                    }
            ]
           }
        },
          {
            $project : {
                username : 1,
                email : 1,
              "subscribed.channel.username" : 1,
               "subscribed.channel.fullName" : 1 
           }
         }
    ])
    if(!subscribedChannel?.length) throw new ApiError(404,"channel is subscribed")

     return  res.status(200).json(new ApiResponse(200,subscribedChannel,"Subscribed channel fetched successFully"))
}) 


// const toggleSubscription = asyncHandler(async(req,res)=>{
   
//     const {channelId} = req.params 
//     const subscriberId = req.user._id
    
//     const channel = await User.findById(channelId)
//     if(!channel) throw new ApiError(404,"No channel found")

//     let  subcriptions = await Subscriptions.findOne({$and : [{channel : channelId},{subscriber:subscriberId}]})
   
//     if(subcriptions) await Subscriptions.findByIdAndDelete(subcriptions._id)
//     else  subcriptions = await Subscriptions.create({subscriber : subscriberId,channel : channelId}) 
 


//     return res.status(200).json(new ApiResponse(200,{},"Subcription toggle successfully")) 
          
// })



module.exports = {
    toggleSubscription,
    getchannelsubscriber,
    getSubscribedchannel
}