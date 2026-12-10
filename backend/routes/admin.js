const express = require('express');
const isAuth = require('../middlewares/isAuth');
const isAdmin = require('../middlewares/isAdmin');
const adminEventsRouter = require('./adminEvents');
const router = express.Router();

router.use(isAuth, isAdmin);

router.use('/events', adminEventsRouter);

module.exports = router;
