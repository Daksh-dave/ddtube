const mongoose = require('mongoose')
const {DB_NAME} = require('../constants')

const connectDB = async () => {
    try{
        const connectionInstance = await mongoose.connect(`${process.env.MONGODB_URL}/${DB_NAME}`, {
            connectTimeoutMS : 6000,
            serverSelectionTimeoutMS : 15000
        })
       /* console.log(connectionInstance);*/
        console.log(`\n Mongoose is successfully Connected !! DB HOST : ${connectionInstance.connection.host} `)
    }
    catch (err){
        console.log("MONGODB connection error",err);
        process.exit(1)
    }
}

module.exports = connectDB