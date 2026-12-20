const mongoose = require('mongoose')

const subscriptionSchema = new mongoose.Schema({
     subscriber : {
        type : mongoose.Schema.Types.ObjectId,
        ref : "User"
     },
     channel : {
        type : mongoose.Schema.Types.ObjectId,
        ref : "User"
     }
},
{ timestamps : true })

const Subscriptions = mongoose.model("Subscriptions",subscriptionSchema)
module.exports = Subscriptions