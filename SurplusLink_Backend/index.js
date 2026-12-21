const express = require('express');
const mongoose = require('mongoose');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken')
const userModel = require('./models/userSchema');
const resourceModel = require('./models/resourceSchema');
const requestModel = require('./models/requestSchema');
const reportModel = require('./models/reportSchema');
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


//JWT Middleware
function middleware(req,res,next){
    let auth = req.headers.authorization;
    if(!auth){
        return res.status(401).send({"message":"Unauthorized User"})
    }
    else{
        let token = auth.split(" ")[1];
        if(!token){
            return res.status(401).send({"message":"Unauthorized User"})
        }
        else{
            jwt.verify(token,process.env.secret_key,async(err,success)=>{
                if(success){
                    try{
                        let user = await userModel.findOne({email:success.email})
                        if(!user || !user.isActive){
                            return res.status(401).send({"message":"User Not Found Or Inactive"})
                        }
                        req.user = user
                        next()
                    }
                    catch(err){
                        res.status(500).send({"message":"Server Failed To Load"})
                    }
                }
                else{
                    res.status(401).send({"message":"Invalid Token"})
                }
            })
        }
    }
}


//Role Middleware
function checkRole(...roles){
    return (req,res,next)=>{
        if(!roles.includes(req.user.role)){
            return res.status(403).send({"message":"Access Denied"})
        }
        next()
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
                jwt.sign({id:data._id,role:data.role,email:data.email},process.env.secret_key,(err,token)=>{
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
        let data
        if(req.user.role === "Admin"){
            data = await resourceModel.find().populate("donorId")
        }
        else{
            data = await resourceModel.find({verificationStatus:"Verified",isActive:true,status:"Available"}).populate("donorId")
        }
        res.status(200).send(data)
    }
    catch(err){
        res.status(500).send({"message":"Server Failed To Load"})
        console.log(err)
    }
})


//Adding New Resources
app.post('/resources',middleware,checkRole("Donor"),async(req,res)=>{
    let userData = req.body
    try{
        if(!req.user.isVerified){
            return res.status(403).send({"message":"Donor Account Not Verified"})
        }
        userData.donorId = req.user._id
        delete userData.status
        delete userData.verificationStatus
        delete userData.isActive
        let data = await resourceModel.create(userData)
        res.status(201).send({"message":"Resource Added Successfully"})
    }
    catch(err){
        res.status(500).send({"message":"Server Failed To Load"})
        console.log(err)
    }
})


//Getting Logged-in Donor's Resources (My Resources page)
app.get('/resources/donor/:donorId',middleware,checkRole("Donor","Admin"),async(req,res)=>{
    let id = req.params.donorId
    try{
        if(req.user.role === "Donor" && req.user._id.toString() !== id){
            return res.status(403).send({"message":"Access Denied"})
        }
        let data = await resourceModel.find({donorId:id}).populate("donorId")
        res.status(200).send(data)
    }
    catch(err){
        res.status(500).send({"message":"Server Failed To Load"})
        console.log(err)
    }
})


//Getting Single Resource Details (Resource Details page)
app.get('/resources/:id',middleware,async(req,res)=>{
    let id = req.params.id
    try{
        let data = await resourceModel.findById(id).populate("donorId")
        if(!data){
            return res.status(404).send({"message":"Resource Not Found"})
        }
        if(req.user.role !== "Admin" && req.user._id.toString() !== data.donorId._id.toString() && data.verificationStatus !== "Verified"){
            return res.status(403).send({"message":"Access Denied"})
        }
        res.status(200).send(data)
    }
    catch(err){
        res.status(500).send({"message":"Server Failed To Load"})
        console.log(err)
    }
})


//Updating a Resource
app.patch('/resources/:id',middleware,checkRole("Donor"),async(req,res)=>{
    let userData = req.body
    let id = req.params.id
    try{
        let resource = await resourceModel.findById(id)
        if(!resource){
            return res.status(404).send({"message":"Resource Not Found"})
        }
        if(resource.donorId.toString() !== req.user._id.toString()){
            return res.status(403).send({"message":"Access Denied"})
        }
        if(resource.status !== "Available"){
            return res.status(400).send({"message":"Only Available Resources Can Be Updated"})
        }
        delete userData.donorId
        delete userData.status
        delete userData.verificationStatus
        delete userData.isActive
        let data = await resourceModel.findByIdAndUpdate(id,userData,{new:true,runValidators:true})
        res.status(200).send({"message":"Field Updated Successfully","data":data})
    }
    catch(err){
        res.status(500).send({"message":"Server Failed To Load"})
        console.log(err)
    }
})


//Deleting a Resource
app.delete('/resources/:id',middleware,checkRole("Donor","Admin"),async(req,res)=>{
    let id = req.params.id
    try{
        let resource = await resourceModel.findById(id)
        if(!resource){
            return res.status(404).send({"message":"Resource Not Found"})
        }
        if(req.user.role === "Donor" && resource.donorId.toString() !== req.user._id.toString()){
            return res.status(403).send({"message":"Access Denied"})
        }
        if(resource.status === "Reserved"){
            return res.status(400).send({"message":"Reserved Resource Cannot Be Deleted"})
        }
        let data = await resourceModel.findByIdAndDelete(id)
        res.status(200).send({"message":"Resource is Deleted"})
    }
    catch(err){
        res.status(500).send({"message":"Server Failed To Load"})
        console.log(err)
    }
})


//Create Resource Request (Receiver sends request)
app.post('/requests',middleware,checkRole("Receiver"),async(req,res)=>{
    let reqData = req.body
    try{
        let resourceId = reqData.resourceId
        let requestedQuantity = reqData.requestedQuantity
        let resource = await resourceModel.findById(resourceId)
        if(!resource || resource.verificationStatus !== "Verified" || !resource.isActive || resource.status !== "Available"){
            return res.status(404).send({"message":"Resource Not Available"})
        }
        if(requestedQuantity > resource.quantity){
            return res.status(400).send({"message":"Requested Quantity Exceeds Available Quantity"})
        }
        let existing = await requestModel.findOne({resourceId:resourceId,receiverId:req.user._id,status:{$in:["Pending","Accepted"]}})
        if(existing){
            return res.status(400).send({"message":"You Have Already Requested This Resource"})
        }
        reqData.receiverId = req.user._id
        reqData.donorId = resource.donorId
        delete reqData.status
        let data = await requestModel.create(reqData)
        res.status(201).send({"message":"Request Sent Successfully"})
    }
    catch(err){
        res.status(500).send({"message":"Server Failed To Load"})
        console.log(err)
    }
})


//Get Requests Received by Donor
app.get('/requests/donor/:donorId',middleware,checkRole("Donor","Admin"),async(req,res)=>{
    let id = req.params.donorId
    try{
        if(req.user.role === "Donor" && req.user._id.toString() !== id){
            return res.status(403).send({"message":"Access Denied"})
        }
        let data = await requestModel.find({donorId:id}).populate("resourceId").populate("receiverId")
        res.status(200).send(data)
    }
    catch(err){
        res.status(500).send({"message":"Server Failed To Load"})
        console.log(err)
    }
})


//Get Requests Sent by Receiver (My Requests page)
app.get('/requests/receiver/:receiverId',middleware,checkRole("Receiver","Admin"),async(req,res)=>{
    let id = req.params.receiverId
    try{
        if(req.user.role === "Receiver" && req.user._id.toString() !== id){
            return res.status(403).send({"message":"Access Denied"})
        }
        let data = await requestModel.find({receiverId:id}).populate("resourceId").populate("donorId")
        res.status(200).send(data)
    }
    catch(err){
        res.status(500).send({"message":"Server Failed To Load"})
        console.log(err)
    }
})


//Update Request Status (Donor accepts or rejects request)
app.patch('/requests/:id/:status',middleware,checkRole("Donor"),async(req,res)=>{
    let id = req.params.id
    let status = req.params.status
    try{
        if(!["Accepted","Rejected"].includes(status)){
            return res.status(400).send({"message":"Invalid Request Status"})
        }
        let data = await requestModel.findById(id)
        if(!data){
            return res.status(404).send({"message":"Request Not Found"})
        }
        if(data.donorId.toString() !== req.user._id.toString()){
            return res.status(403).send({"message":"Access Denied"})
        }
        if(data.status !== "Pending"){
            return res.status(400).send({"message":"Request Already Processed"})
        }
        let resource = await resourceModel.findById(data.resourceId)
        if(status === "Accepted"){
            if(!resource || resource.status !== "Available"){
                return res.status(400).send({"message":"Resource Is Not Available"})
            }
            await resourceModel.findByIdAndUpdate(data.resourceId,{status:"Reserved"})
            await requestModel.updateMany({resourceId:data.resourceId,_id:{$ne:id},status:"Pending"},{status:"Rejected"})
        }
        let updated = await requestModel.findByIdAndUpdate(id,{status:status},{new:true,runValidators:true})
        res.status(200).send({"message":"Request Status Updated","data":updated})
    }
    catch(err){
        res.status(500).send({"message":"Server Failed To Load"})
        console.log(err)
    }
})


//Cancel or Delete a Request (Receiver)
app.delete('/requests/:id',middleware,checkRole("Receiver"),async(req,res)=>{
    let id = req.params.id
    try{
        let data = await requestModel.findById(id)
        if(!data){
            return res.status(404).send({"message":"Request Not Found"})
        }
        if(data.receiverId.toString() !== req.user._id.toString()){
            return res.status(403).send({"message":"Access Denied"})
        }
        if(data.status !== "Pending"){
            return res.status(400).send({"message":"Only Pending Requests Can Be Deleted"})
        }
        let deleted = await requestModel.findByIdAndDelete(id)
        res.status(200).send({"message":"Request Deleted Successfully"})
    }
    catch(err){
        res.status(500).send({"message":"Server Failed To Load"})
        console.log(err)
    }
})


//Get Single Request by ID
app.get('/requests/:id',middleware,async(req,res)=>{
    let id = req.params.id
    try{
        let data = await requestModel.findById(id).populate("resourceId").populate("receiverId").populate("donorId").populate("volunteerId")
        if(!data){
            return res.status(404).send({"message":"Request Not Found"})
        }
        let userId = req.user._id.toString()
        if(req.user.role !== "Admin" && data.receiverId._id.toString() !== userId && data.donorId._id.toString() !== userId && (!data.volunteerId || data.volunteerId._id.toString() !== userId)){
            return res.status(403).send({"message":"Access Denied"})
        }
        res.status(200).send(data)
    }
    catch(err){
        res.status(500).send({"message":"Server Failed To Load"})
        console.log(err)
    }
})


//Admin - Verify User
app.patch('/admin/users/:id/verify',middleware,checkRole("Admin"),async(req,res)=>{
    let id = req.params.id
    let isVerified = req.body.isVerified
    try{
        if(typeof isVerified !== "boolean"){
            return res.status(400).send({"message":"Invalid Verification Value"})
        }
        let data = await userModel.findByIdAndUpdate(id,{isVerified:isVerified},{new:true,runValidators:true})
        if(!data){
            return res.status(404).send({"message":"User Not Found"})
        }
        res.status(200).send({"message":"User Verification Updated"})
    }
    catch(err){
        res.status(500).send({"message":"Server Failed To Load"})
        console.log(err)
    }
})


//Admin - Activate or Deactivate User
app.patch('/admin/users/:id/active',middleware,checkRole("Admin"),async(req,res)=>{
    let id = req.params.id
    let active = req.body.isActive
    try{
        if(typeof active !== "boolean"){
            return res.status(400).send({"message":"Invalid Active Status"})
        }
        let data = await userModel.findByIdAndUpdate(id,{isActive:active},{new:true,runValidators:true})
        if(!data){
            return res.status(404).send({"message":"User Not Found"})
        }
        res.status(200).send({"message":"User Active Status Updated"})
    }
    catch(err){
        res.status(500).send({"message":"Server Failed To Load"})
        console.log(err)
    }
})


//Admin - Verify Resource
app.patch('/admin/resources/:id/verify',middleware,checkRole("Admin"),async(req,res)=>{
    let id = req.params.id
    let status = req.body.verificationStatus
    try{
        if(!["Verified","Rejected"].includes(status)){
            return res.status(400).send({"message":"Invalid Verification Status"})
        }
        let data = await resourceModel.findByIdAndUpdate(id,{verificationStatus:status},{new:true,runValidators:true})
        if(!data){
            return res.status(404).send({"message":"Resource Not Found"})
        }
        res.status(200).send({"message":"Resource Verification Updated"})
    }
    catch(err){
        res.status(500).send({"message":"Server Failed To Load"})
        console.log(err)
    }
})


//Admin - Assign Volunteer to Request
app.patch('/admin/requests/:id/assign/:volunteerId',middleware,checkRole("Admin"),async(req,res)=>{
    let id = req.params.id
    let volunteerId = req.params.volunteerId
    try{
        let volunteer = await userModel.findOne({_id:volunteerId,role:"Volunteer",isActive:true,isVerified:true})
        if(!volunteer){
            return res.status(404).send({"message":"Verified Volunteer Not Found"})
        }
        let request = await requestModel.findById(id)
        if(!request){
            return res.status(404).send({"message":"Request Not Found"})
        }
        if(request.status !== "Accepted"){
            return res.status(400).send({"message":"Volunteer Can Be Assigned Only After Request Acceptance"})
        }
        let data = await requestModel.findByIdAndUpdate(id,{volunteerId:volunteerId},{new:true,runValidators:true})
        res.status(200).send({"message":"Volunteer Assigned Successfully","data":data})
    }
    catch(err){
        res.status(500).send({"message":"Server Failed To Load"})
        console.log(err)
    }
})


//Volunteer - Get Assigned Requests
app.get('/requests/volunteer/:volunteerId',middleware,checkRole("Volunteer","Admin"),async(req,res)=>{
    let id = req.params.volunteerId
    try{
        if(req.user.role === "Volunteer" && req.user._id.toString() !== id){
            return res.status(403).send({"message":"Access Denied"})
        }
        let data = await requestModel.find({volunteerId:id}).populate("resourceId").populate("receiverId").populate("donorId")
        res.status(200).send(data)
    }
    catch(err){
        res.status(500).send({"message":"Server Failed To Load"})
        console.log(err)
    }
})


//Volunteer - Mark Resource as Picked Up
app.patch('/volunteer/requests/:id/pickup',middleware,checkRole("Volunteer"),async(req,res)=>{
    let id = req.params.id
    try{
        let request = await requestModel.findById(id)
        if(!request){
            return res.status(404).send({"message":"Request Not Found"})
        }
        if(!request.volunteerId || request.volunteerId.toString() !== req.user._id.toString()){
            return res.status(403).send({"message":"Access Denied"})
        }
        if(request.status !== "Accepted"){
            return res.status(400).send({"message":"Request Is Not Accepted"})
        }
        let data = await requestModel.findByIdAndUpdate(id,{pickupStatus:"Picked Up"},{new:true,runValidators:true})
        res.status(200).send({"message":"Resource Picked Up Successfully","data":data})
    }
    catch(err){
        res.status(500).send({"message":"Server Failed To Load"})
        console.log(err)
    }
})


//Volunteer - Mark Resource as Delivered
app.patch('/volunteer/requests/:id/delivery',middleware,checkRole("Volunteer"),async(req,res)=>{
    let id = req.params.id
    try{
        let request = await requestModel.findById(id)
        if(!request){
            return res.status(404).send({"message":"Request Not Found"})
        }
        if(!request.volunteerId || request.volunteerId.toString() !== req.user._id.toString()){
            return res.status(403).send({"message":"Access Denied"})
        }
        if(request.pickupStatus !== "Picked Up"){
            return res.status(400).send({"message":"Resource Must Be Picked Up First"})
        }
        let data = await requestModel.findByIdAndUpdate(id,{deliveryStatus:"Delivered",status:"Completed"},{new:true,runValidators:true})
        await resourceModel.findByIdAndUpdate(request.resourceId,{status:"Completed"})
        res.status(200).send({"message":"Resource Delivered Successfully","data":data})
    }
    catch(err){
        res.status(500).send({"message":"Server Failed To Load"})
        console.log(err)
    }
})


//Receiver - Report a Resource
app.post('/reports',middleware,checkRole("Receiver"),async(req,res)=>{
    let reportData = req.body
    try{
        let resourceId = reportData.resourceId
        let resource = await resourceModel.findById(resourceId)
        if(!resource){
            return res.status(404).send({"message":"Resource Not Found"})
        }
        let existing = await reportModel.findOne({resourceId:resourceId,reportedBy:req.user._id,status:"Pending"})
        if(existing){
            return res.status(400).send({"message":"You Have Already Reported This Resource"})
        }
        reportData.reportedBy = req.user._id
        delete reportData.status
        let data = await reportModel.create(reportData)
        res.status(201).send({"message":"Resource Reported Successfully"})
    }
    catch(err){
        res.status(500).send({"message":"Server Failed To Load"})
        console.log(err)
    }
})


//Admin - Get All Reports
app.get('/admin/reports',middleware,checkRole("Admin"),async(req,res)=>{
    try{
        let data = await reportModel.find().populate("resourceId").populate("reportedBy")
        res.status(200).send(data)
    }
    catch(err){
        res.status(500).send({"message":"Server Failed To Load"})
        console.log(err)
    }
})


//Admin - Update Report Status
app.patch('/admin/reports/:id',middleware,checkRole("Admin"),async(req,res)=>{
    let id = req.params.id
    let status = req.body.status
    try{
        if(!["Reviewed","Resolved","Rejected"].includes(status)){
            return res.status(400).send({"message":"Invalid Report Status"})
        }
        let data = await reportModel.findByIdAndUpdate(id,{status:status},{new:true,runValidators:true})
        if(!data){
            return res.status(404).send({"message":"Report Not Found"})
        }
        res.status(200).send({"message":"Report Status Updated"})
    }
    catch(err){
        res.status(500).send({"message":"Server Failed To Load"})
        console.log(err)
    }
})



//Connecting to Database
mongoose.connect(process.env.MONGO_URI)
.then(()=>console.log("Connected to Database"))
.catch((err)=>console.log(err))


//Assigning a port Number
app.listen(process.env.port || 3000,()=>{
     console.log(`Server is Running on Port ${process.env.port}`);
})
