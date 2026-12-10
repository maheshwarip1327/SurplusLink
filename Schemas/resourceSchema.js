
const mongoose = require('mongoose')

let resourceSchema = mongoose.Schema({
    title:{
        type:String,
        required:[true,"Title Is Required"],
        minlength:[3,"Minimum Enter Atleast 3 Characters"],
        trim:true
    },
    description:{
        type:String,
        required:[true,"Description Is Required"],
        trim:true
    },
    category:{
        type:String,
        required:[true,"Category Is Required"],
        enum:["Food","Clothes","Books","Educational Supplies","Household Essentials","Others"]
    },
    quantity:{
        type:Number,
        required:[true,"Quantity Is Required"],
        min:[1,"Quantity Must Be At Least 1"]
    },
    unit:{
        type:String,
        enum:["Kg","Grams","Litres","Packets","Packs","Pieces","Pairs","Dozen","Sets","Boxes","Bottles","Bundles","Notebooks","Books"],
        required:[true,"Unit Is Required"]
    },
    image:{
        type:String,
        default:""
    },
    district:{
        type:String,
        required:[true,"District Is Required"],
        trim:true
    },
    city:{
        type:String,
        required:[true,"City Is Required"],
        trim:true
    },
    area:{
        type:String,
        required:[true,"Area Is Required"],
        trim:true
    },
    expiryDate:{
        type:Date,
        default:null
    },
    status:{
        type:String,
        enum:["Available","Reserved","Completed","Expired"],
        default:"Available"
    },
    verificationStatus:{
        type:String,
        enum:["Pending","Verified","Rejected"],
        default:"Pending"
    },
    isActive:{
        type:Boolean,
        default:true
    },
    donorId:{
        type:mongoose.Schema.Types.ObjectId,
        ref:"users",
        required:[true,"Donor Id Is Required"]
    }
},{timestamps:true})

let resourceModel = mongoose.model("resources",resourceSchema)

module.exports = resourceModel
