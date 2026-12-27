function log(level, message, meta = {}) {
    const entry = {
        level,
        time: new Date().toISOString(),
        message,
        ...meta
    };
    const serialized = JSON.stringify(entry);
    if (level === 'error') {
        console.error(serialized);
    } else if (level === 'warn') {
        console.warn(serialized);
    } else {
        console.log(serialized);
    }
}

module.exports = {
    info: (msg, meta) => log('info', msg, meta),
    warn: (msg, meta) => log('warn', msg, meta),
    error: (msg, meta) => log('error', msg, meta)
};
