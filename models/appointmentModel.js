'use strict';

const getAll = (db, userId) =>
    new Promise((resolve, reject) => {
        db.all('SELECT * FROM appointments WHERE userId = ? ORDER BY date ASC, time ASC',
            [userId], (err, rows) => err ? reject(err) : resolve(rows));
    });

const getById = (db, id, userId) =>
    new Promise((resolve, reject) => {
        db.get('SELECT * FROM appointments WHERE id = ? AND userId = ?',
            [id, userId], (err, row) => err ? reject(err) : resolve(row));
    });

const isSlotTaken = (db, date, time, userId, excludeId = null) =>
    new Promise((resolve, reject) => {
        const sql = excludeId
            ? 'SELECT id FROM appointments WHERE date=? AND time=? AND userId=? AND id!=?'
            : 'SELECT id FROM appointments WHERE date=? AND time=? AND userId=?';
        const params = excludeId ? [date, time, userId, excludeId] : [date, time, userId];
        db.get(sql, params, (err, row) => err ? reject(err) : resolve(!!row));
    });

const create = (db, { userId, name, service, date, time }) =>
    new Promise((resolve, reject) => {
        db.run('INSERT INTO appointments (userId, name, service, date, time) VALUES (?,?,?,?,?)',
            [userId, name, service, date, time],
            function (err) { err ? reject(err) : resolve({ id: this.lastID, userId, name, service, date, time }); });
    });

const update = (db, id, userId, { name, service, date, time }) =>
    new Promise((resolve, reject) => {
        db.run('UPDATE appointments SET name=?, service=?, date=?, time=? WHERE id=? AND userId=?',
            [name, service, date, time, id, userId],
            function (err) { err ? reject(err) : resolve(this.changes); });
    });

const remove = (db, id, userId) =>
    new Promise((resolve, reject) => {
        db.run('DELETE FROM appointments WHERE id=? AND userId=?', [id, userId],
            function (err) { err ? reject(err) : resolve(this.changes); });
    });

module.exports = { getAll, getById, isSlotTaken, create, update, remove };
