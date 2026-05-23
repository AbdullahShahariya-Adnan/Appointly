'use strict';

const model = require('../models/appointmentModel');
const VALID_SERVICES = ['Consultation', 'Tech Support', 'Design Review'];

const validate = ({ name, service, date, time }) => {
    const e = [];
    if (!name || !name.trim())         e.push('Client name is required.');
    else if (name.trim().length < 2)   e.push('Name must be at least 2 characters.');
    else if (name.trim().length > 50)  e.push('Name must not exceed 50 characters.');
    if (!service || !VALID_SERVICES.includes(service)) e.push('Please select a valid service.');
    if (!date)                         e.push('Date is required.');
    else if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) e.push('Invalid date format.');
    if (!time)                         e.push('Time is required.');
    else if (!/^\d{2}:\d{2}$/.test(time)) e.push('Invalid time format.');
    return e;
};

exports.getAppointments = async (req, res, next) => {
    try {
        const rows = await model.getAll(req.app.get('db'), req.session.userId);
        res.json(rows);
    } catch (err) { next(err); }
};

exports.createAppointment = async (req, res, next) => {
    try {
        const { name, service, date, time } = req.body;
        const errors = validate({ name, service, date, time });
        if (errors.length) return res.status(400).json({ message: errors[0] });

        const db    = req.app.get('db');
        const taken = await model.isSlotTaken(db, date, time, req.session.userId);
        if (taken)  return res.status(409).json({ message: 'That time slot is already booked.' });

        const appt = await model.create(db, { userId: req.session.userId, name: name.trim(), service, date, time });
        res.status(201).json(appt);
    } catch (err) { next(err); }
};

exports.updateAppointment = async (req, res, next) => {
    try {
        const { id }                        = req.params;
        const { name, service, date, time } = req.body;
        const errors = validate({ name, service, date, time });
        if (errors.length) return res.status(400).json({ message: errors[0] });

        const db       = req.app.get('db');
        const existing = await model.getById(db, id, req.session.userId);
        if (!existing) return res.status(404).json({ message: 'Appointment not found.' });

        const taken = await model.isSlotTaken(db, date, time, req.session.userId, id);
        if (taken)  return res.status(409).json({ message: 'That time slot is already booked.' });

        await model.update(db, id, req.session.userId, { name: name.trim(), service, date, time });
        res.json({ id: Number(id), name: name.trim(), service, date, time });
    } catch (err) { next(err); }
};

exports.deleteAppointment = async (req, res, next) => {
    try {
        const changes = await model.remove(req.app.get('db'), req.params.id, req.session.userId);
        if (!changes) return res.status(404).json({ message: 'Appointment not found.' });
        res.json({ message: 'Deleted successfully.' });
    } catch (err) { next(err); }
};
