'use strict';

const isAuthenticated = (req, res, next) => {
    if (req.session && req.session.userId) return next();
    res.status(401).json({ error: 'Unauthorized. Please log in first.' });
};

module.exports = isAuthenticated;
