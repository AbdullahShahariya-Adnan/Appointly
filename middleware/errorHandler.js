'use strict';

const errorHandler = (err, req, res, next) => { // eslint-disable-line no-unused-vars
    const status  = err.status || err.statusCode || 500;
    const message = err.message || 'Internal Server Error';
    if (process.env.NODE_ENV !== 'production') console.error(`[ERROR] ${req.method} ${req.originalUrl}\n`, err.stack || err);
    res.status(status).json({ error: message });
};

module.exports = errorHandler;
