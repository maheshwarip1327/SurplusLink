const mongoose = require('mongoose')

const reportSchema = new mongoose.Schema({
    resourceId:{
        type:mongoose.Schema.Types.ObjectId,
        ref:"resources",
        required:[true,"Resource Id Is Required"]
    },
    reportedBy:{
        type:mongoose.Schema.Types.ObjectId,
        ref:"users",
        required:[true,"Reported By Is Required"]
    },
    reason:{
        type:String,
        required:[true,"Report Reason Is Required"]
    },
    description:{
        type:String,
        default:"",
        trim:true
    },
    status:{
        type:String,
        enum:["Pending","Reviewed","Resolved","Rejected"],
        default:"Pending"
    }
},{timestamps:true})

let reportModel = mongoose.model("reports",reportSchema)
module.exports = reportModel
