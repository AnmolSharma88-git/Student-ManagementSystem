const bcrypt= require('bcrypt');
const jwt = require ('jsonwebtoken');

const Student = require('../model/student');
const Faculty = require('../model/faculty');

const loginUser = async (req,res) =>{
    try{
        // what will change if i do pass role also in structuring
        const {email,password} = req.body;
        const role = typeof req.body.role === 'string' ? req.body.role.trim().toLowerCase() : '';
        if(!email || !password || !role){
            return res.status(400).json({
                message:'Email , Password and role are required'
            });
        }
       let user;
       if (role==="student"){
            user = await Student.findOne({
                email:email.toLowerCase().trim()
            }).select('+password');
        } else if (role ==='faculty' || role=== 'admin'){
            user= await Faculty.findOne({
                email:email.toLowerCase().trim(),
                role:role
            }).select('+password');
        } else {
            return res.status(400).json({
                message: 'Check role again'
            });
        }
        if (!user){
            return res.status(400).json({
                message:'User not found or invalid email or password'
            });
        }
        // if user exists tehn match email password
        const passwordIsHashed = /^\$2[aby]\$\d{2}\$/.test(user.password);
        const correctPassword = passwordIsHashed
            ? await bcrypt.compare(password, user.password)
            : password === user.password;
        if(!correctPassword ) {
            return res.status(400).json({
                message:'Invalid email or password'
            });
        }

        if (!passwordIsHashed) {
            user.password = await bcrypt.hash(password, 10);
            await user.save();
        }

        // make the session when email and password matched
        const token = jwt.sign({
            id:user._id,
            role:user.role
        },process.env.JWT_SECRET,{expiresIn: '2d'});
        return res.status(200).json({
            message:'Login Successfully',
            token,
            user:{
                id:user._id,
                name:user.name,
                email:user.email,
                role:user.role
            }
        });
    } catch (error){
        return res.status(500).json({
            message:'Login failed, maybe some internal error'
        })
    }
}

const getCurrentUser = async (req,res) =>{
    try{
        const{id,role} = req.user;
        let user;
        if(role === 'student'){
            user = await Student.findById(id)
            .select('-password');
        } else if(role==='faculty' || role==='admin'){
            user = await Faculty.findById(id)
            .select('-password');
                
        } else {
            return res.status(403).json({
                message: 'Invalid user role'
            });
        }
        if (!user){
            return res.status(404).json({
                message:'User not found'
            });
        }
        return res.status(200).json({
            message:'Current User Fetched Successfully',user
        });
    } catch(error){
        return res.status(500).json({
            message:'Failed to fetch Current User , maybe some internal error'
        })
    }
};

module.exports={loginUser,getCurrentUser};
