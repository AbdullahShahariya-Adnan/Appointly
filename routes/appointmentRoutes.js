'use strict';

const express         = require('express');
const router          = express.Router();
const isAuthenticated = require('../middleware/auth');
const { getAppointments, createAppointment, updateAppointment, deleteAppointment } =
    require('../controllers/appointmentController');

router.use(isAuthenticated);

router.get('/',       getAppointments);
router.post('/',      createAppointment);
router.put('/:id',    updateAppointment);
router.delete('/:id', deleteAppointment);

module.exports = router;
