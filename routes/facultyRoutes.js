
const express = require("express");
const router = express.Router();

const {
    getAllFaculty,
    getFacultyById,
    getManagedFaculty,
    getManagedFacultyById,
    createFaculty,
    updateFaculty,
    deleteFaculty
} = require("../controllers/facultyController");
const authMiddleware = require('../middleware/authMiddleware');
const allowRoles = require('../middleware/roleMiddleware');

router.get('/manage', authMiddleware, allowRoles(['admin']), getManagedFaculty);
router.get('/manage/:id', authMiddleware, allowRoles(['admin']), getManagedFacultyById);
router.get('/', getAllFaculty);
router.get('/:id', getFacultyById);
router.post('/',authMiddleware,allowRoles(['admin']), createFaculty);
router.put('/me', authMiddleware, allowRoles(['faculty', 'admin']), updateFaculty);
router.put('/:id',authMiddleware,allowRoles(['admin']),updateFaculty);
router.delete('/:id',authMiddleware,allowRoles(['admin']),deleteFaculty);

module.exports = router;
