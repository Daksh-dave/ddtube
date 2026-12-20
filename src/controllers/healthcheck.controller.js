const ApiError = require("../utils/ApiError")
const ApiResponse = require("../utils/ApiResponse")
const asyncHandler = require("../utils/asyncHandler")

const healthcheck = asyncHandler(async(req,res)=>{
    return res.status(200).json(new ApiResponse(200,{},"Server is healthy"))
})

module.exports = healthcheck