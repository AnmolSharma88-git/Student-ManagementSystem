
const Faculty = require('../model/faculty');

exports.getAllFaculty = async (req, res) => {
    try {
        const faculty = await Faculty.find({ role: 'faculty' })
            .select('name department specialization');
        res.status(200).json(faculty);
    } catch (error) {
        res.status(500).json({ message: 'Could not load faculty' });
    }
};

exports.getFacultyById = async (req, res) => {
    try {
        const faculty = await Faculty.findOne({
            _id: req.params.id,
            role: 'faculty'
        }).select('name department specialization');
        if (!faculty) {
            return res.status(404).json({message: "Faculty not found"});
        }
        res.status(200).json(faculty);
    } catch (error) {
        res.status(500).json({ message: 'Could not load faculty member' });
    }
};

exports.getManagedFaculty = async (req, res) => {
    try {
        const faculty = await Faculty.find({ role: 'faculty' })
            .select('-password -passwordChangedAt');
        res.status(200).json(faculty);
    } catch (error) {
        res.status(500).json({ message: 'Could not load faculty directory' });
    }
};

exports.getManagedFacultyById = async (req, res) => {
    try {
        const faculty = await Faculty.findOne({
            _id: req.params.id,
            role: 'faculty'
        }).select('-password -passwordChangedAt');
        if (!faculty) {
            return res.status(404).json({ message: "Faculty not found" });
        }
        return res.status(200).json(faculty);
    } catch (error) {
        return res.status(500).json({ message: 'Could not load faculty member' });
    }
};

exports.createFaculty = async (req,res) =>{
    try{
        const faculty = await Faculty.create({
            ...req.body,role: 'faculty'
        });
        const facultyData = faculty.toObject();
        delete facultyData.password;
        res.status(201).json({ message: "faculty created successfully!", faculty: facultyData });
    } catch (error){
        res.status(400).json({error: error.message});
    }
};

exports.updateFaculty= async (req, res) =>{
    try{
        let allowedFields;
        const isSelfUpdate = !req.params.id;
        if (isSelfUpdate && !['faculty', 'admin'].includes(req.user.role)) {
            return res.status(403).json({ message: "You don't have permission to update this profile" });
        }

        if (isSelfUpdate && req.user.role === 'faculty') {
            allowedFields = ['name', 'email', 'phone', 'experience'];
        } else if (isSelfUpdate && req.user.role === 'admin') {
            allowedFields = ['name', 'email', 'phone'];
        } else if (req.user.role === 'admin') {
            allowedFields = ['name', 'email', 'phone', 'dob','specialization','department', 'experience', 'role'];
        } else {
            return res.status(403).json({ message: "You don't have permission to update faculty" });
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

        const faculty = await Faculty.findById(isSelfUpdate ? req.user.id : req.params.id);
        if (!faculty) {
            return res.status(404).json({message:"faculty not found"});
        }

        Object.assign(faculty, updates);
        await faculty.save();
        const facultyData = faculty.toObject();
        delete facultyData.password;
        res.status(200).json ({message:"faculty Updated Successfully", faculty: facultyData });
    } catch(error) {
        res.status(400).json({error: error.message});
    }
}

exports.deleteFaculty = async (req, res) => {
    try {
        const faculty = await Faculty.findByIdAndDelete(req.params.id);
        if (!faculty) {
            return res.status(404).json({message: "Faculty not found"});
        }
        res.status(200).json({message: "Faculty deleted successfully!"});
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
};
