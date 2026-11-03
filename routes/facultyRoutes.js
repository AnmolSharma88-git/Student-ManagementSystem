
const express = require("express");
const router = express.Router();

const {getAllFaculty,getFacultyById,createFaculty,updateFaculty,deleteFaculty,} = require("../controllers/facultyController");
const authMiddleware = require('../middleware/authMiddleware');
const allowRoles = require('../middleware/roleMiddleware');

router.get('/', getAllFaculty);
router.get('/:id', getFacultyById);
router.post('/',authMiddleware,allowRoles(['admin']), createFaculty);
router.put('/me', authMiddleware, allowRoles(['faculty', 'admin']), updateFaculty);
router.put('/:id',authMiddleware,allowRoles(['admin']),updateFaculty);
router.delete('/:id',authMiddleware,allowRoles(['admin']),deleteFaculty);

module.exports = router;
