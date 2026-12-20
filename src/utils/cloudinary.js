const cloudinary = require('cloudinary').v2
const fs = require('fs')

cloudinary.config({
    cloud_name : process.env.CLOUD_NAME,
    api_key : process.env.CLOUDINARY_API_KEY,
    api_secret : process.env.CLOUDINARY_API_SECRET 
})

const removeLocalFile = (localFilePath) => {
    if (localFilePath && fs.existsSync(localFilePath)) {
        fs.unlinkSync(localFilePath)
    }
}

const  uploadOnCloudinary = async (localFilePath) => {
     try {
      if(!localFilePath) return null
      const response = await cloudinary.uploader.upload(localFilePath,{
        resource_type:"auto"
    })
    console.log('file is uploading Successful with url :  ' , response.url)
        
    removeLocalFile(localFilePath)
    return response;

} catch (err){
    console.log("Error while file uploading : " , err);
    removeLocalFile(localFilePath) // remove the locally saved file  
    return null
  }
}


module.exports = uploadOnCloudinary 