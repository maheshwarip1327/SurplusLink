const express = require('express')
const mongoose = require('mongoose')
const bcrypt = require('bcrypt')
const jwt = require('jsonwebtoken')
const userModel = require('./Schemas/userSchema')
const resourceModel = require('./Schemas/resourceSchema')



//Creating a server
const app = express()

app.use(express.json())


//Register Endpoint
app.post("/register",(req,res)=>{
    let userData = req.body
    try{
        bcrypt.hash(userData.password,10,async(err,hashP)=>{
            if(hashP){
                userData.password = hashP
                let data = await userModel.create(userData)
                res.status(201).send({"message":"User Created Successfully"})
            }
        })
    }
    catch(err){
        console.log(err)
    }
})


//Login Endpoint
app.post("/login",async(req,res)=>{
    let userData = req.body
    try{
        let data = await userModel.findOne({email:userData.email})
        if(!data){
            res.send({"message":"User Not Found"})
        }
        else{
           bcrypt.compare(userData.password,data.password,(err,success)=>{
            if(success){
                jwt.sign(userData.email,"Mahi@27",(err,token)=>{
                    if(token){
                        res.send({"message":"User Login Sucessful","Token":token})
                    }
                    else{
                        res.send({"message":"Token Not Generated"})
                    }
                })
            }
            else{
                res.send({"message":"Incorrect Password"})
            }
           })
        }
    }
    catch(err){
        console.log(err)
    }
})


//Resource Endpoint
app.get('/resources',async(req,res)=>{
    try{
        let data = await resourceModel.find()
        res.send(data)
    }
    catch(err){
        console.log(err)
    }
})


//Connecting to Database
mongoose.connect("mongodb://localhost:27017/SurplusLink")
.then(()=>console.log("Connected to Database"))
.catch((err)=>console.log(err))


//Assigning a port Number
app.listen(5000,()=>{
    console.log("Server is running on port 5000")
})