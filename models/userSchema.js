const mongoose = require('mongoose')

let userSchema = mongoose.Schema({
    name:{
        type:String,
        required:[true,"Name Is Required"],
        minlength:[3,"Minimum Enter Atleast 3 Characters"],
        trim:true
    },
    age:{
        type:Number,
        required:[true,"Age Is Required"],
        min:[16,"Minimum Age Should Be 16"]
    },
    email:{
        type:String,
        required:[true,"Email Is Required"],
        unique:[true,"Email Already Registered"],
        trim:true,
        lowercase:true
    },
    password:{
        type:String,
        required:[true,"Password Is Required"],
        minlength:[8,"Minimum Enter Atleast 8 Characters"]
    },
    role:{
        type:String,
        enum:["Donor","Receiver","Volunteer","Admin"],
        required:[true,"Role Is Required"]
    },
    address:{
        type:String,
        required:[true,"Address Is Required"],
        trim:true
    },
    city:{
        type:String,
        required:[true,"City Is Required"],
        trim:true
    },
    state:{
        type:String,
        required:[true,"State Is Required"],
        trim:true
    },
    phone:{
        type:String,
        required:[true,"Phone Number Is Required"],
        unique:[true,"Phone Number Already Registered"],
        minlength:[10,"Minimum Enter Atleast 10 Characters"],
        maxlength:[10,"Maximum Enter Only 10 Characters"]
    },
    pincode:{
        type:String,
        required:[true,"Pincode Is Required"]
    },
    profileImage:{
        type:String,
        default:""
    },
    isVerified:{
        type:Boolean,
        default:false
    },
    isActive:{
        type:Boolean,
        default:true
    }
},{timestamps:true})

let userModel = mongoose.model("users",userSchema)
module.exports = userModel
