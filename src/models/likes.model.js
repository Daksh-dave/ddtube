const  mongoose = require("mongoose")

const likesSchema = new mongoose.Schema({
    tweet : {
        type : mongoose.Schema.Types.ObjectId,
        ref : "Tweets"
    },
    comment : {
        type : mongoose.Schema.Types.ObjectId,
        ref : "Comment"
    },
     video : {
       type : mongoose.Schema.Types.ObjectId,
       ref : "video"
    },
     likedBy : {
      type : mongoose.Schema.Types.ObjectId,
      ref : "User"
    }
},{timestamps : true})

const Likes = mongoose.model("Likes",likesSchema)
module.exports = Likes