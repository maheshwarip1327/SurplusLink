const express = require('express');
const mongoose = require('mongoose');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken')
const userModel = require('./Schemas/userSchema');
const resourceModel = require('./Schemas/resourceSchema');
const requestModel = require('./Schemas/requestSchema');
require('dotenv').config();
const helmet = require('helmet');
const limiter = require('express-rate-limit');



//Creating a server
const app = express()
app.use(express.json())

app.use(helmet())

const rateLimit = limiter.rateLimit({
    windowMs:5*60*1000,
    limit:5,
    message:"Please Try After 5 Minutes"
})

app.use("/login",rateLimit)
app.use("/register",rateLimit)


function middleware(req,res,next){
    let auth = req.headers.authorization;
    if(!auth){
        res.status(401).send({"message":"Unauthorized User"})
    }
    else{
        let token = auth.split(" ")[1];
        if(!token){
            res.status(401).send({"message":"Unauthorized User"})
        }
        else{
            jwt.verify(token,process.env.secret_key,(err,success)=>{
                if(success){
                    next()
                }
                else{
                    res.status(401).send({"message":"Invalid Token"})
                }
            })
        }
    }
}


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
                jwt.sign(userData.email,process.env.secret_key,(err,token)=>{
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


//Getting all Resources
app.get('/resources',middleware,async(req,res)=>{
    try{
        let data = await resourceModel.find()
        res.send(data)
    }
    catch(err){
        console.log(err)
    }
})


//Adding New Resources
app.post('/resources',middleware,async(req,res)=>{
    let userData = req.body
    try{
        let data = await resourceModel.create(userData)
        res.status(201).send({"message":"Resource Added Successfully"})
    }
    catch(err){
        res.status(500).send({"message":"Server Failed To Load"})
        console.log(err)
    }
})


//Getting Logged-in Donor's Resources (My Resources page)
app.get('/resources/donor/:donorId',middleware,async(req,res)=>{
    let id = req.params.donorId
    try {
        let data = await resourceModel.find({ donorId: id })
        res.status(200).send(data)
    }
    catch (err) {
        res.status(500).send({ "message": "Server Failed To Load" })
        console.log(err)
    }
})

//Getting Single Resource Details (Resource Details page)
app.get('/resources/:id',middleware,async(req,res)=>{
    let id = req.params.id
    try {
        let data = await resourceModel.findById(id).populate("donorId")
        if (!data) {
            return res.status(404).send({ "message": "Resource Not Found" })
        }
        res.status(200).send(data)
    }
    catch (err) {
        res.status(500).send({ "message": "Server Failed To Load" })
        console.log(err)
    }
})


//Updating a Resource
app.patch('/resources/:id',middleware,async(req,res)=>{
    let userData = req.body
    let id = req.params.id
    try{
        let data = await resourceModel.findByIdAndUpdate(id,userData)
        res.status(201).send({"message":"Field Updated Successfully"})
    }
    catch(err){
        res.status(500).send({"message":"Server Failed To Load"})
        console.log(err)
    }
})


//Deleting a Resource
app.delete('/resources/:id',middleware,async(req,res)=>{
    let id = req.params.id
    try {
        let data = await resourceModel.findByIdAndDelete(id)
        if (!data) {
            return res.status(404).send({ "message": "Resource Not Found" })
        }
        res.status(200).send({ "message": "Resource is Deleted" })
    }
    catch (err) {
        res.status(500).send({ "message": "Server Failed To Load" })
        console.log(err)
    }
})


// Create Resource Request (Receiver sends request)
app.post('/requests',middleware,async(req,res)=>{
    let reqData = req.body
    try {
        let data = await requestModel.create(reqData)
        res.status(201).send({ "message": "Request Sent Successfully"})
    }
    catch (err) {
        res.status(500).send({ "message": "Server Failed To Load" })
        console.log(err)
    }
})

// Get Requests Received by Donor 
app.get('/requests/donor/:donorId',middleware,async(req,res)=>{
    let id = req.params.donorId
    try {
        let data = await requestModel.find({ donorId: id }).populate("resourceId").populate("receiverId")
        res.status(200).send(data)
    }
    catch (err) {
        res.status(500).send({ "message": "Server Failed To Load" })
        console.log(err)
    }
})

// Get Requests Sent by Receiver (My Requests page)
app.get('/requests/receiver/:receiverId',middleware,async(req,res)=>{
    let id = req.params.receiverId;
    try {
        let data = await requestModel.find({ receiverId: id }).populate("resourceId").populate("donorId")
        res.status(200).send(data)
    }
    catch (err) {
        res.status(500).send({ "message": "Server Failed To Load" })
        console.log(err)
    }
})

// Update Request Status (Donor accepts or rejects request)
app.patch('/requests/:id/:status',middleware,async(req,res)=>{
    let id = req.params.id
    let status = req.params.status
    try {
        let data = await requestModel.findById(id)
        if (!data) {
            return res.status(404).send({"message":"Request Not Found"})
        }
        let updated = await requestModel.findByIdAndUpdate(id,{status:status},{new:true,runValidators:true})
        if(status === "Accepted"){
            await resourceModel.findByIdAndUpdate(data.resourceId,{status:"Reserved"})
        }
        else if(status === "Rejected"){
            await resourceModel.findByIdAndUpdate(data.resourceId,{status:"Available"})
        }
        else if(status === "Completed"){
            await resourceModel.findByIdAndUpdate(data.resourceId,{status:"Completed"})
        }
        res.status(200).send({"message":"Request Status Updated"})
    }
    catch(err) {
        res.status(500).send({"message":"Server Failed To Load"})
        console.log(err)
    }
})

// Cancel or Delete a Request
app.delete('/requests/:id',middleware,async(req,res)=>{
    let id = req.params.id
    try {
        let deleted = await requestModel.findByIdAndDelete(id)
        if (!deleted) {
            return res.status(404).send({ "message": "Request Not Found" })
        }
        res.status(200).send({ "message": "Request Deleted Successfully"})
    }
    catch (err) {
        res.status(500).send({ "message": "Server Failed To Load" })
        console.log(err)
    }
})

// Get Single Request by ID
app.get('/requests/:id',middleware,async(req,res)=>{
    let id = req.params.id
    try {
        let data = await requestModel.findById(id).populate("resourceId").populate("receiverId").populate("donorId")
        if (!data) {
            return res.status(404).send({ "message": "Request Not Found" })
        }
        res.status(200).send(data)
    }
    catch (err) {
        res.status(500).send({ "message": "Server Failed To Load" })
        console.log(err)
    }
})

//Connecting to Database
mongoose.connect(process.env.MONGO_URI)
.then(()=>console.log("Connected to Database"))
.catch((err)=>console.log(err))


//Assigning a port Number
app.listen(process.env.port,()=>{
    console.log("Server is running on port 3000")
})