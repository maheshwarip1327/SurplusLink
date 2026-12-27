const mongoose = require('mongoose');

async function withOptionalTransaction(work) {
    const session = await mongoose.startSession();
    try {
        let result;
        await session.withTransaction(async () => {
            result = await work(session);
        });
        return result;
    } catch (err) {
        const msg = String(err?.message || '');
        const isStandaloneNotSupported =
            msg.includes('Transaction numbers are only allowed on a replica set') ||
            msg.includes('replica set') ||
            err?.code === 20;

        if (isStandaloneNotSupported) {
            if (process.env.NODE_ENV === 'production') {
                throw new Error('MongoDB replica set transactions are required in production');
            }
            return await work(null);
        }
        throw err;
    } finally {
        await session.endSession();
    }
}

module.exports = { withOptionalTransaction };
