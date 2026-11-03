const Student = require('../model/student');

exports.getAllStudents = async (req,res) =>{
    try {
        const students = await Student.find();
        res.status(200).json(students);
    } catch(error) {
        res.status(500).json({error:error.message });
    }
}

exports.getStudentById = async (req, res) => {
    try {
        const student = await Student.findById(req.params.id);
        if (!student) {
            return res.status(404).json({ message: "Student not found" });
        }
        res.status(200).json(student);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
};

exports.createStudent = async (req,res) =>{
    try{
        const student = await Student.create({
            ...req.body,
            role: 'student'
        });
        const studentData = student.toObject();
        delete studentData.password;
        res.status(201).json({ message: "student created successfully!", student: studentData });
    } catch (error){
        res.status(400).json({error: error.message});
    }
};

exports.updateStudent = async (req, res) =>{
    try{
        const isSelfUpdate = !req.params.id;
        if (isSelfUpdate && req.user.role !== 'student') {
            return res.status(403).json({ message: "Only students can update their own profile" });
        }

        let allowedFields;
        if (isSelfUpdate) {
            allowedFields = ['name', 'email', 'phone', 'password', 'address', 'semester'];
        } else if (req.user.role === 'admin') {
            // , password, enrollementNumber 
            allowedFields = [
                'name', 'email', 'phone', 'dob', 'gender', 'address',
                 'department', 'semester', 'admissionDate', 'status','role'
            ];
        } else if (req.user.role === 'faculty') {
            allowedFields = ['department', 'semester', 'status'];
        } else {
            return res.status(403).json({ message: "You don't have permission to update students" });
        }

        const updates = {};
        for (const field of allowedFields) {
            if (req.body[field] !== undefined) {
                updates[field] = req.body[field];
            }
        }

        if (Object.keys(updates).length === 0) {
            return res.status(400).json({ message: 'No valid fields provided to update' });
        }

        const student = await Student.findById(isSelfUpdate ? req.user.id : req.params.id);
        if (!student) {
            return res.status(404).json({message:"Student not found"});
        }

        Object.assign(student, updates);
        await student.save();
        const studentData = student.toObject();
        delete studentData.password;
        res.status(200).json ({message:"Student Updated Successfully", student: studentData });
    } catch(error) {
        res.status(400).json({error: error.message});
    }
}

exports.deleteStudent = async (req, res ) => {
    try {
        const student = await Student.findByIdAndDelete(req.params.id);
        if(!student){
            return res.status(404).json({message: "Student not found"});
        }
        res.status(200).json({message:"Student deleted Successfully"});
    } catch(error) {
        res.status(400).json({error: error.message});
    }
}