const mongoose = require('mongoose');
const mongooseAggregatePaginate = require('mongoose-aggregate-paginate-v2')
const bcrypt = require('bcrypt')
const jwt = require('jsonwebtoken')

const userSchema = new mongoose.Schema({
      username : {
        type : String,
        required : true,
        unique : true ,
        index : true
    },
      email : {
        type : String,
        required : true,
        unique : true 
      },
      fullName : {
      type : String,
      required : true,
      index : true
      },
      password : {
        type : String,
        required : [true,"Password is required"],
        select : false
      },
      objectHistory : [{
        type : mongoose.Schema.Types.ObjectId,
        ref : "Video"
      }],
      coverImage : {
           type : String,
      },
      avatar : {
        type : String, // cloudnary
        required : true
      },
      refreshTokens : {
        type : String,
        select : false
      }
},{timestamps : true})

// pre hook 
userSchema.pre("save",async function(){
    
    if(!this.isModified("password")) return 
    
    this.password = await bcrypt.hash(this.password,10)

})


// method
userSchema.methods.isPasswordCorrect = async function (password){
    return await bcrypt.compare(password,this.password)
}


userSchema.methods.generateAccessToken = async function(){ 
   return await jwt.sign({
        _id:this._id,
        email : this.email,
        username : this.username
    },
    process.env.ACCESS_TOKEN_SECRECT,
    {
        expiresIn : process.env.ACCESS_TOKEN_EXPIRY
    }
)
}

userSchema.methods.generateRefreshToken = async function(){
       return await jwt.sign({
        _id:this._id,
    },
    process.env.REFRESH_TOKEN_SECRECT,
    {
        expiresIn :process.env.REFRESH_TOKEN_EXPIRY
    }
)
}


userSchema.plugin(mongooseAggregatePaginate)

// exporting the schema
const User = mongoose.model("User",userSchema);
module.exports = User