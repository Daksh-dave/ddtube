const asyncHandler = require('../utils/asyncHandler')
const ApiError = require('../utils/ApiError')
const jwt = require('jsonwebtoken')
const User = require('../models/user.model')

const verifyjwt = asyncHandler( async(req,_,next) => {
try{
    const token = req.cookies?.AccessToken || req.header("Authorization")?.replace("Bearer ","")
     
    
    if(!token) throw new ApiError(401,"Unauthorized request");
        
     const decodedToken = jwt.verify(token,process.env.ACCESS_TOKEN_SECRECT)


     const user = await User.findById(decodedToken?._id);
    if(!user) throw new ApiError(401,"Invalid Access token")
    
        req.user = user
        next()//will get error
} catch (err){
    throw new ApiError(401,err?.message || "Invalid access Token")
}

})

module.exports = verifyjwt