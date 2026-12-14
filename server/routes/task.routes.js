const express = require('express');
const { createTask, getTasks, getTask, updateTask, addComment } = require('../controllers/task.controller');
const { verifyToken, verifyAdmin } = require('../middleware/auth.middleware');

const router = express.Router();

router.get('/', verifyToken, getTasks);
router.post('/', verifyAdmin, createTask);
router.get('/:id', verifyToken, getTask);
router.put('/:id', verifyToken, updateTask);
router.post('/:id/comments', verifyToken, addComment);

module.exports = router;
