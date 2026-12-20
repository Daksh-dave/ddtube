require('dotenv').config()

const mongoose = require('mongoose')
const connectDB = require('./db/index');
const app = require('./App')

const dns = require("dns");

dns.setServers(["8.8.8.8", "1.1.1.1"]);

const port = process.env.PORT || 3000

connectDB().then(()=>{
       app.listen(port,()=>{
      console.log(`The server is working on ${port}`)
       })
}).catch((e)=> { 
    console.log("Database connection Failed",e)
})













/*
const express = require('express')
const app = express()
const port = process.env.PORT

/*app.get('/', (req, res) => res.send('Hello World!'))
app.listen(port, () => console.log(`Example app listening on port ${port}!`))




;( async()=>{
    try{
        await mongoose.connect(`${process.env.MONGODB_URL}/${DB_NAME}`)
        app.on("error",(error)=>(console.log("Error" , error)))
         
       app.listen(port, () => console.log(`Example app listening on port ${port}!`)) 

    } catch (err){
        console.log("Error ",err)
        throw err
    }

})()*/