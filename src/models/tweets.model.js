const mongoose = require("mongoose")
const { refreshAccessToken } = require("../controllers/user.controller")


const tweetsSchema = new  mongoose.Schema({
       content : {
        type : String,
        required : true,
        trim : true
       },
       owner : {
        type : mongoose.Schema.Types.ObjectId,
        ref : "User",
        required : true
       },
       coverPhoto : {
           type : String
       },
       coverPhotoId : {
              type : String,
              trim : true
       }
},{timestamps : true})


const Tweets = mongoose.model("Tweets",tweetsSchema)
module.exports = Tweets