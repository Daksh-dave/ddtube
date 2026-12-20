const mongoose = require('mongoose')
const mongooseAggregatePaginate = require('mongoose-aggregate-paginate-v2')
const viSchema = new mongoose.Schema({
    video : {
        type : String,
        required : true,
    },
    videoPublicId : {
       type :  String,
       required : true,
       trim : true
    },
    thumbnail : {
        type : String,
        required : true
    },
     thumbnailPublicId : {
       type :  String,
       required : true,
       trim : true
    },
    title : {
        type : String,
        required : true,
    },
    description : {
          type : String,
          required : true
    },
    duration : {
     type : Number,
     required : true   
    },
    view : {
        type : Number,
        required  : true,
        default : 0,
    },
    isPublished : {
        type : Boolean,
        default : true
    },
    owner : {
        type : mongoose.Schema.Types.ObjectId,
        ref : "User",
        required : true
    }
    
},{timestamps : true})

viSchema.plugin(mongooseAggregatePaginate)
const Video = mongoose.model("Video",viSchema);
module.exports = Video