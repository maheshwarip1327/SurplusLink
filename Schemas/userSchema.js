const mongoose = require('mongoose')
let userSchema = mongoose.Schema({
    name:{
        type:String,
        required:[true,"Name Is Required"],
        minlength:[3,"Minimum Enter Atleast 3 Character"]
    },
    age:{
        type:Number,
        required:[true,"Age Is Required"],
        min:[16,"Minimum Age should be more than 16"]
    },
    email:{
        type:String,
        required:[true,"Email Is Required"],
        unique:[true,"Email Already Registered"]
    },
    password:{
        type:String,
        required:[true,"Password Is Required"],
        minlength:[8,"Minimum Enter Atleast 8 Characters"]
    },
    role:{
        type:String,
        enum:["Donor","Receiver"],
        required:[true,"Role Is Required"]
    },
    address:{
        type:String,
        required:[true,"Address Is Required"]
    },
    city:{
        type:String,
        required:[true,"City Is Required"]
    },
    state:{
        type:String,
        required:[true,"State Is Required"]
    },
    phone: {
        type: String,
        required: [true, "Phone Number Is Required"],
        unique:[true,"Phone Number Already Registered"],
        minlength:[10,"Minimum Enter Atleast 10 Characters"]
    },
    pincode: {
        type: String,
        required: [true, "Pincode Is Required"]
    },
    profileImage: {
        type: String,
        default: ""
    },
    isVerified: {
        type: Boolean,
        default: false
    },
    isActive: {
        type: Boolean,
        default: true
    }
},{timestamps:true})

let userModel = mongoose.model("users",userSchema)

module.exports = userModel