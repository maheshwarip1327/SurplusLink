const mongoose = require('mongoose')
let resourceSchema = mongoose.Schema({
    title:{
        type:String,
        required:[true,"Title Is Required"],
        minlength:[3,"Minimum Enter Atleast 3 characters"]
    },
    description:{
        type:String,
        required:[true,"Description Is Required"]
    },
    category:{
        type:String,
        required:[true,"Category Is Required"],
        enum:["Food","Clothes","Books","Educational Supplies","Household Essentials","Others"]
    },
    quantity:{
        type:Number,
        required:[true,"Quantity Is Required"]
    },
    unit:{
        type:String,
        enum:["Kg","Grams","Litres","Packets","Packs","Pieces","Pairs","Dozen","Sets","Boxes",
                                                 "Bottles","Bundles","Notebooks","Books"],
        required: [true, "Unit Is Required"]
    },
    image:{
        type:String,
    },
    district:{
        type:String,
        required:[true,"District Is Required"]
    },
    city:{
        type:String,
        required:[true,"City Is Required"]
    },
    area:{
        type:String,
        required:[true,"Area Is Required"]
    },
    expiryDate:{
        type:String,
        default:new Date().toLocaleDateString()
    },
    status:{
        type:String,
        required:[true,"Status Is Required"],
        enum:["Available","Reserved","Completed","Expired"],
        default:"Available"
    },
    donorId:{
        type:mongoose.Schema.Types.ObjectId,
        "ref":"users",
        required:[true,"Donor Id Is Required"]
    }
})

let resourceModel = mongoose.model("resources",resourceSchema)

module.exports = resourceModel