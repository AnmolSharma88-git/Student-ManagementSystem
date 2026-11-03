
const express = require("express");
const router = express.Router();

const {getAllCourses,getCourseById,createCourse,updateCourse,deleteCourse,} = require("../controllers/courseController");
const authMiddleware = require('../middleware/authMiddleware');
const allowRoles = require('../middleware/roleMiddleware');


router.get('/', getAllCourses);
router.get('/:id', getCourseById);
router.post('/', authMiddleware, allowRoles(['faculty', 'admin']), createCourse);
router.put('/:id', authMiddleware,allowRoles(['faculty', 'admin']),updateCourse);
router.delete('/:id', authMiddleware, allowRoles(['faculty', 'admin']),deleteCourse);
module.exports = router;
