const asyncHandler = require("../utils/asyncHandler")
const ApiError = require("../utils/ApiError")
const User = require("../models/user.model")
const  uploadOnCloudinary = require('../utils/cloudinary')
const ApiResponse = require("../utils/ApiResponse")
const jwt = require('jsonwebtoken')
const { default: mongoose } = require("mongoose")


const getCookieOptions = () => ({
  httpOnly : true,
  secure : process.env.NODE_ENV === "production",
  sameSite : process.env.NODE_ENV === "production" ? "none" : "lax",
})

const generateAccessAndRefreshTokens = async(userId) => {
  try{
    const user = await User.findById(userId)
    //if(!user) throw new ApiError(401,"Unauthorized")
    const AccessToken = await user.generateAccessToken()
    const RefreshToken = await user.generateRefreshToken()
      
//   console.log("AccessToken:", AccessToken);
// console.log("AccessToken type:", typeof AccessToken);

    user.refreshTokens = RefreshToken
   await user.save({validateBeforeSave : false})
   
   return {AccessToken,RefreshToken}

  } catch ( error){
    throw new ApiError(500,"Server Internal Error")
  }
}



const registerUser = asyncHandler( async(req,res)=>{
    
    const{ fullName , email , username , password  } = req.body || {}
    
  //  if(fullName===""){
  //    throw new ApiError(400,"Enter the FullName")
  //  }

  if([fullName,username,email,password].some((field)=> !field || field.trim() ==="")){
       throw new ApiError(400,"Enter all required Data")
  }
  // email validation
 const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if(!emailRegex.test(email)){
    throw new ApiError(400,"Enter the valid email")
  }

const check = await User.findOne({$or : [{username},{email}]})
if(check){
    throw new ApiError(409,"User  with Username or email already exist");
}

// here add avatar?.[0] this will handle case if avatar does not exist while req.file?.avatar[0]?.path does not handle this case 
let avatarurl
let coverurl  

const avatarLocalPath = req.files?.avatar?.[0]?.path

if(!avatarLocalPath){
        throw new ApiError(400,"avatar is Required")
    }
  //console.log(`The url for local path of avatar : ${avatarLocalPath}`)  

  avatarurl= await uploadOnCloudinary(avatarLocalPath)
     
if(!avatarurl) throw new ApiError(500,"Internal server Error in uploaing avatar")
     

    const coverLocalPath = req.files?.coverImage?.[0]?.path

    if(coverLocalPath){
        coverurl= await uploadOnCloudinary(coverLocalPath)
       if(!coverurl) throw new ApiError(500,"Internal server Error in uploaing Cover Image")
    } 
  
 const userCreated = await User.create({fullName,username  ,email,avatar : avatarurl.url,coverImage : coverurl?.url || "",password})
 const createdUser = await User.findById(userCreated?._id)
 if(!createdUser) throw new ApiError(500,"Internal server Error ")
  
    return res.status(201).json(
        new ApiResponse(201,createdUser,"User Registered Successfully")
    )
   
}) 

const loginUser = asyncHandler( async(req,res)=>{

    const { email, password }= req.body;
     
  if([email,password].some((fields)=>fields?.trim()==="")){
       throw new ApiError(400,"Enter the require input carfully for Login")
     }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
   
    if(!emailRegex.test(email)){
      throw new ApiError(400,"Check your email,Enter valid email!!")
    }

    const user = await User.findOne({email}).select("+password");
    if(!user) throw new ApiError(404,"No User with given email found,Kindly register the your given Email");
        

   const passworCheck = await user.isPasswordCorrect(password)
   if(!passworCheck) throw new ApiError(401,"Password Incorrect,Enter Correct Password!!!")
    

    const {AccessToken,RefreshToken} = await generateAccessAndRefreshTokens(user._id)
 
        const loggedInUser = await User.findById(user._id)
        
        const options = getCookieOptions()
          return res.status(200).cookie("AccessToken",AccessToken,options).cookie("RefreshToken",RefreshToken,options).json(
            new ApiResponse(200,{user : loggedInUser,AccessToken,RefreshToken},"User Logged IN successfully")
          )  
  })

  const logout = asyncHandler(async(req,res)=>{
           
    await User.findByIdAndUpdate(req.user._id,{ 
      $set : {
              refreshTokens : undefined
            }
          }
        )
      
  
     const options = getCookieOptions()

        return res.status(200).clearCookie("AccessToken",options).clearCookie("RefreshToken",options).json(new ApiResponse(200,{},"User Logged out successfully"))
          })


const refreshAccessToken = asyncHandler(async(req,res) => {
            
  const incomingRefreshToken =  req.cookies.RefreshToken || req.body.RefreshToken
  if(!incomingRefreshToken){
    throw new ApiError(401,"Unauthorized request") 
  }
try{
  const decoded = jwt.verify(incomingRefreshToken,process.env.REFRESH_TOKEN_SECRECT)
  console.log(decoded);
  const user = await User.findById(decoded?._id).select("+refreshTokens")
  console.log(user)
  if(!user) throw new ApiError(401,"Invalid Refresh Token")

  console.log(incomingRefreshToken)
    if(incomingRefreshToken !== user?.refreshTokens){
      throw new ApiError(401,"Refresh token expired or used")
    }

    const options = getCookieOptions()

  const {AccessToken,RefreshToken} = await generateAccessAndRefreshTokens(user?._id)
   
   return res.status(200).cookie("AccessToken",AccessToken,options).cookie("RefreshToken",RefreshToken,options).json(new ApiResponse(200,{AccessToken,RefreshToken},"Access token refresh succesfully"))
  } catch(err){
    throw new ApiError(401,err?.message || "Invalid Refresh Token")
  }

})


const changeCurrentPassword = asyncHandler(async(req,res)=>{
    
  const {oldPassword,newPassword} = req.body;
  if([oldPassword,newPassword].some((fields)=>fields?.trim()==="")){
        throw new ApiError(400,"Enter old Password and New Password")
  }

  const user = await User.findById(req.user._id).select("+password")
  if(!user) throw new ApiError(404,"USer Not found");
  
  const checkPassword = await user.isPasswordCorrect(oldPassword);
  if(!checkPassword) throw new ApiError(401,"Old Password Incorrect!!")

  user.password = newPassword
  await user.save()

  return res.status(200).json(new ApiResponse(200,{},"Password Updated SuccessFully"))

})

const getCurrentUser = asyncHandler(async(req,res)=>{
    //  const user = await User.findById(req.user._id)     
    //  if(!user) throw new ApiError(401,"Unauthorized user")
     
      return res.status(200).json(new ApiResponse(200,req.user,"User Fetched successfull"));    
})

const updateAccountDetails = asyncHandler( async(req,res) => {
  
  const {newEmail,fullName} = req.body
  
  if([newEmail,fullName].some((fields)=>fields?.trim()==="")) throw new ApiError(400,"FullName and Email is required")
  
  const user = await User.findByIdAndUpdate(req.user?._id,{
    $set : {
      fullName : fullName,
      email : newEmail
    }
  },
  {new : true}
    )
   
    if(!user) throw new ApiError(401,"user not found")

      return res.status(200).json(new ApiResponse(200,{user : user},"Fullname and email are updated successfull successfull"))
})


const updateUserAvatar = asyncHandler(async(req,res)=>{
     const avatarLocalPath = req.file?.path 
     if(!avatarLocalPath) throw new ApiError(400,"avatar file is missing")
     
      const avatar = await uploadOnCloudinary(avatarLocalPath)

      if(!avatar.url) {
        throw new ApiError(500,"Internal Server Error!!!,Error in cloudinary url Uploading")
      }      
 
     const user = await User.findByIdAndUpdate(req.user?._id,{
      $set : {
        avatar : avatar.url
      }
     })

     if(!user) throw new ApiError(401,"Error in authantication")
     
      return res.status(200).json(new ApiResponse(200,{user},"Avatar is update successfully"))
})

const updateUserCoverImage  = asyncHandler(async(req,res)=>{
  const coverImageLocalPath = req.file?.path
  if(!coverImageLocalPath) throw new ApiError(401,"Cover image is not missing")

    const coverUrl = await uploadOnCloudinary(coverImageLocalPath);
    if(!coverUrl.url) throw new ApiError(500,"Internal Server Error!!!,Failed  to upload image on cloudinary")

    const user = await User.findByIdAndUpdate(req.user?._id,{
      $set : {
        coverImage : coverUrl.url
      }
    })
    
    if(!user) throw  new ApiError(500,"Fail in updating the image")

      return res.status(200).json(new ApiResponse(200,{user},"Cover Image successfully"))

})



const getUserChannelProfile = asyncHandler(async(req,res)=>{
  
  const {username} = req.params
  
  if(!username?.trim()){
    throw new ApiError(400,"Username is missing")
  }

  const channel = await User.aggregate([
    {
      $match : {
         username : username
        }
    },
    {
        $lookup : {
          from : "subscriptions",
          localField : "_id",
          foreignField : "channel",
          as : "Subscribers"
        }
    },
    {  
         $lookup : {
          from : "subscriptions",
          localField : "_id",
          foreignField : "subscriber",
          as : "Subscribed"
         }
    },
    {
       $addFields : {
        subscribersCount : { $size : "$Subscribers" },
        subscribedCount : {$size : "$Subscribed"},
        isSubscribed : req.user?._id
          ? {
              $cond : {
                if : {$in : [new mongoose.Types.ObjectId(req.user._id),"$Subscribers.subscriber"]},
                then : true,
                else : false
              }
            }
          : false
       }
    },
    {
      $project : {
         fullName : 1,
         avatar : 1,
         username : 1,
         coverImage : 1,
          subscribedCount : 1,
          subscribersCount : 1,
          isSubscribed : 1,
      }
    }
])
  
console.log(channel);

if(!channel?.length) throw new ApiError(404,"Channel does not exists") 

  return res.status(200).json(new ApiResponse(200,channel[0],"Channel Fetched successfully"))

})


// const getWatchHistory = asyncHandler(async(req,res)=>{
  
//   const {username} = req.params;
//   if(!username?.trim()) throw new ApiError(400,"No user found");

//   const history = await User.aggregate([
//     {
//     $match : {
//       username : username
//     }
//   },
//   {
//     $lookup : {
//       from : "videos",
//       localField : "objectHistory",
//       foreignField : "_id",
//       as : "Videos"
//     }
//   },
//   {
//     $unwind :"$Videos"
//   },
//   { 
//     $project :{
//       username : 1,
//       Videos : 1
//     }
//   }
// ])

// if(!history?.length) throw new ApiError(404,"No Video History");

// return req.status(200).json(new ApiResponse(200,history[0],"Video history fetched successfully"))
// })

const getWatchHistory = asyncHandler( async(req,res)=>{
  const user = User.aggregate([
    {
         $match : {
          _id : new mongoose.Types.ObjectId(req.user._id)
         }
    },
     {
      $lookup : {
         from : "videos",
         localField : "objectHistory",
         foreignField : '_id',
         as : "watchHistory",
         pipeline : [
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
             owner : {
              $first : "$owner"
             }
            }
          }
         ]
      }
    }
  ])

if(!user?.length) throw new ApiError(404,"No Video History found")
return res.status(200).json(new ApiResponse(200,user[0].watchHistory,"watchHistory fetched successfully "))
})




module.exports = { getCurrentUser,loginUser ,registerUser,logout,refreshAccessToken,changeCurrentPassword,updateAccountDetails,updateUserAvatar,updateUserCoverImage,getUserChannelProfile,getWatchHistory}
