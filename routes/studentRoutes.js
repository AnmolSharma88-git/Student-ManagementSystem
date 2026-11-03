
const express = require("express");
const router = express.Router();

const {getAllStudents,getStudentById,createStudent,updateStudent,deleteStudent,} = require("../controllers/studentController");
const authMiddleware = require('../middleware/authMiddleware');
const allowRoles  = require('../middleware/roleMiddleware');

router.get('/', authMiddleware, allowRoles(['faculty', 'admin']), getAllStudents);
router.get('/:id', authMiddleware, allowRoles(['faculty', 'admin']), getStudentById);
router.post('/', authMiddleware, allowRoles(['faculty', 'admin']), createStudent);
router.put('/me', authMiddleware, allowRoles(['student']), updateStudent);
router.put('/:id', authMiddleware,allowRoles(['faculty','admin']), updateStudent);
router.delete('/:id',authMiddleware,allowRoles(['faculty','admin']), deleteStudent);

module.exports = router;
