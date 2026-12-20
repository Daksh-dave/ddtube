const mongoose = require("mongoose");

const playlistSchema = new mongoose.Schema({
    name : {
        type : String,
        required : true,
        trim : true
    },
    description : {
        type : String,
        require  : true,
        trim : true,
    },
     videos : [{
        type : mongoose.Schema.Types.ObjectId,
        ref  : "Video"
    }],
    owner : {
        type : mongoose.Schema.Types.ObjectId,
        ref : "User",
        required : true
    }
},{timestamps : true})

const Playlist = mongoose.model("Playlist",playlistSchema)
module.exports = Playlist