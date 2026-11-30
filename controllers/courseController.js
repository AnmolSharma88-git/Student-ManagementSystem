const Course = require('../model/course');


exports.getAllCourses = async (req,res) =>{
    try {
        const courses = await Course.find()
            .select('courseName courseCode department semester description');
        res.status(200).json(courses);
    } catch(error) {
        res.status(500).json({error:error.message });
    }
}

exports.getCourseById = async (req, res) => {
    try {
        const courses = await Course.findById(req.params.id)
            .select('courseName courseCode department semester description');
        if (!courses) {
            return res.status(404).json({ message: "Course not found" });
        }
        res.status(200).json(courses);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
};

exports.createCourse = async (req,res) =>{
    try{
        const courses = await Course.create(req.body);
        res.status(201).json({ message: "Course created successfully!", courses });
    } catch (error){
        res.status(400).json({error: error.message});
    }
};

exports.updateCourse = async (req,res) => {
    try{
        let allowedFields;
        if (req.user.role === 'admin') {
            allowedFields = ['courseName', 'courseCode', 'description', 'department', 'semester'];
        } else if (req.user.role === 'faculty') {
            allowedFields = ['courseName', 'description', 'semester'];
        } else {
            return res.status(403).json({ message: "You don't have permission to update courses" });
        }

        const updates = {};
        for (const field of allowedFields) {
            if (req.body[field] !== undefined) {
                updates[field] = req.body[field];
            }
        }

        const course = await Course.findByIdAndUpdate(
            req.params.id, updates, { new: true, runValidators: true }
        );
        if(!course){
            return res.status(404).json({message: "Course not found "});
        }
        res.status(200).json({message: "Course updated successfully", course});
    } catch (error) {
        res.status(500).json({error: error.message});
    }
};

exports.deleteCourse = async(req,res) =>{
    try{
        const courses = await Course.findByIdAndDelete(req.params.id);
        if(!courses ){
            return res.status(404).json({message : "Course not found"});
        }
        res.status(200).json({messahe:"Course deleted sucessfully"});
    } catch (error) {
        res.status(500).json({error: error.message});
    }
};