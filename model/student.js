const mongoose = require('mongoose');
const bcrypt = require('bcrypt');

const studentSchema = new mongoose.Schema ({
    name: {
        type:String,
        required:[true,"Name is required"],
        trim:true,
        validate :[
            {
                validator: function (value){
                    return (typeof value === 'string' && value.trim() !== '');
                },
                message: "Name should be string"
            },
            {
                validator: function (value){
                    return (value.length>=2 && value.length <=50);
                }, message: "Name shoule be 2-50 characters"
            }
        ]
    },
    email: {
        type:String,
        required:[true,"Email is required"],
        trim:true,
        unique:true,
        lowercase:true,
        validate :[
            {
                validator: function(value){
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
                    return (typeof value === 'string' && value.trim() !== '');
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
    phone: {
        type:Number,
        required :[true,"Phone is required"],
        trim:true,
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
    dob:{
        type:Date,
        required:[true,"DOB is required"],
    },
    gender:{
        type:String,
        required:[true,"Gender is required"],
        trim:true,
        lowercase:true,
        enum:['male','female','other']
    },
    address:{
        type:String,
        required:[true,"Address is required"],
        trim:true,
    },
    enrollementNumber:{
        type:Number,
        required:false,
        trim:true,
        validate:[
            {
                validator:function(value){
                    return (typeof value === 'number' && value.toString().length === 6);
                },
                message: "Please enter a valid 6-digit enrollement number"
            }
        ]
    },
    department:{
        type:String,
        required:[true,"Department is required"],
        trim:true,
        lowercase:true
    },
    semester:{
        type:Number,
        required:[true,"Semester is required"],
        trim:true,
        validate:[
            {
                validator:function(value){
                    return (typeof value === 'number' && value >= 1 && value <= 8);
                },
                message: "Semester should be a number between 1 and 8"
            }
        ]
    },
    admissionDate:{
        type:Date,
        required:[true,"Admission date is required"]
    },
    status:{
        type:String,
        required:[true,"Status is required"],
        trim:true,
        lowercase:true,
        enum:['active','dropout','graduated'],
        default:'active'
    },
    role:{
        type:String,
        required:[true,"Role is required"],
        trim:true,
        lowercase:true,
        default:'student',
        enum:['student'],
        validate:[
            {
                validator:function(value){
                    return typeof value === 'string' && value.trim() !== '';
                },
                message: "Role should be a non-empty string"
            }
        ]
    }
},{timestamps:true });

studentSchema.index({ enrollementNumber: 1 }, { unique: true, sparse: true });

studentSchema.pre('save', async function () {
    if (!this.isModified('password')) return;
    this.password = await bcrypt.hash(this.password, 10);
});

module.exports = mongoose.model ('Student',studentSchema);