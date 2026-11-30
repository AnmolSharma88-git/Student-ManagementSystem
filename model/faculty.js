const mongoose = require('mongoose');
const bcrypt = require('bcrypt');

const facultySchema = new mongoose.Schema({
    name:{
        type:String,
        required:true,
        trim:true,
        validate:[
            {
                validator:function(value){
                    return typeof value === 'string' && value.trim() !== '';
                },
                message: "Name should be a non-empty string"
            },
            {
                validator:function(value){
                    return value.length >= 2 && value.length <= 50;
                },
                message: "Name should be 2-50 characters long"
            }
        ]
    },
    email:{
        type:String,
        required:[true,"Email is required"],
        unique:true,
        trim:true,
        lowercase:true,
        validate:[
            {
                validator:function(value){
                    return typeof value === 'string' && value.trim() !== '';
                },
                message: "Email should be a non-empty string"
            },
            {
                validator:function(value){
                    return (/^[^\s@]+@[^\s@]+\.[A-Za-z]{2,}$/.test(value));
                },
                message: "Please enter a valid email"
            }
        ]
    },
    password:{
        type:String,
        required:[true,"Password is required"],
        select:false,
        trim:true,
        validate:[
            {
                validator:function(value){
                    return typeof value === 'string' && value.trim() !== '';
                },
                message: "Password should be a non-empty string"
            },
            {
                validator:function(value){
                    return value.length >= 6;
                },
                message: "Password should be at least 6 characters long"
            },
            {
                validator:function(value){
                    return /[A-Z]/.test(value) && /[a-z]/.test(value) && /\d/.test(value) && /[!@#$%^&*(),.?":{}|<>]/.test(value);
                },
                message: "Password should contain at least one uppercase letter, one lowercase letter, one digit, and one special character"
            }
        ]
    },
    passwordChangedAt:{
        type:Date,
        select:false
    },
    phone:{
        type:Number,
        required:[true,"Phone number is required"],
        unique:true,
        validate:[
            {
                validator:function(value){
                    return (typeof value === 'number' && value.toString().length === 10);
                },
                message: "Please enter a valid 10-digit phone number"
            }
        ]
    },
    employeeId:{
        type:Number,
        required:[true,"Employee ID is required"],
        unique:[true,"Employee ID must be unique"],
        validate:[
            {
                validator:function(value){
                    return (typeof value === 'number' && value.toString().length === 6);
                },
                message: "Please enter a valid 6-digit employee ID"
            }
        ]
    },
    specialization:{
        type:String,
        required:[true,"Specialization is required"],
        trim:true,
        validate:[
            {
                validator:function(value){
                    return typeof value === 'string' && value.trim() !== '';
                },
                message: "Specialization should be a non-empty string"
            }
        ]
    },
    department:{
        type:String,
        required:[true,"Department is required"],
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
    experience:{
        type:Number,
        default:0,
        validate:[
            {
                validator:function(value){ 
                    return typeof value === 'number' && value >= 0;
                },
                message: "Experience should be a non-negative number"
            }
        ]
    },
    role:{
        type:String,
        lowercase:true,
        trim:true,
        required:[true,"Role is required"],
        enum:['faculty','admin'],
        default:'faculty',
        validate:[
            {
                validator:function(value){
                    return typeof value === 'string' && value.trim() !== '';
                },
                message: "Role should be a non-empty string"
            }
        ]
    }

},{ timestamps:true});

facultySchema.pre('save', async function () {
    if (!this.isModified('password')) return;
    this.password = await bcrypt.hash(this.password, 10);
});

module.exports = mongoose.model ('Faculty',facultySchema);