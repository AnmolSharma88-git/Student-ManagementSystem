const mongoose = require('mongoose');
const courseSchema = new mongoose.Schema({
    courseName: {
        type:String,
        required:true,
        trim:true,
        validate:[
            {
                validator:function(value){
                    return typeof value === 'string' && value.trim() !== '';
                },
                message: "Course name should be a non-empty string"
            }
        ]
    },
    courseCode: {
        type:String,
        required:true,
        trim:true,
        unique:true,
        validate:[
            {
                validator:function(value){
                    return typeof value === 'string' && value.trim() !== '';
                },
                message: "Course code should be a non-empty string"
            }
        ]
    },
    description: {
        type:String,
        validate:[
            {
                validator:function(value){
                    return typeof value === 'string' && value.trim() !== '';
                },
                message: "Description should be a non-empty string"
            }
        ]
    },
    department:{
        type:String,
        trim:true,
        validate:[
            {
                validator:function(value){
                    return typeof value === 'string' && value.trim() !== '';
                },
                message: "Department should be a non-empty string"
            }
        ]
    },
    semester:{
        type:Number,
        enum:[1,2,3,4,5,6,7,8],
        default:1,
        validate:[
            {
                validator:function(value){
                    return (typeof value === 'number' && value >= 1 && value <= 8);
                },
                message: "Semester should be a number between 1 and 8"
            }
        ]
    },
    
} ,{timestamps:true});

module.exports = mongoose.model ('Course', courseSchema)