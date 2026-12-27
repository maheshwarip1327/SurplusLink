const { Server } = require('socket.io');
const jwt = require('jsonwebtoken');
const mongoose = require('mongoose');
const userModel = require('../models/userSchema');
const requestModel = require('../models/requestSchema');

let ioInstance = null;

function initSocket(httpServer, corsOptions) {
    ioInstance = new Server(httpServer, {
        cors: corsOptions
    });

    ioInstance.use(async (socket, next) => {
        try {
            const authHeader = socket.handshake.headers?.authorization || '';
            const rawToken =
                socket.handshake.auth?.token ||
                (authHeader.startsWith('Bearer ') ? authHeader.split(' ')[1] : null);

            if (!rawToken) {
                return next(new Error('Unauthorized: Missing token'));
            }

            const decoded = jwt.verify(rawToken, process.env.secret_key);
            if (!decoded || !decoded.id) {
                return next(new Error('Unauthorized: Invalid token'));
            }

            const user = await userModel.findById(decoded.id).select('-password');
            if (!user || !user.isActive) {
                return next(new Error('Unauthorized: User not found or inactive'));
            }

            socket.user = user;
            return next();
        } catch {
            return next(new Error('Unauthorized: Invalid or expired token'));
        }
    });

    ioInstance.on('connection', (socket) => {
        const userId = socket.user._id.toString();
        socket.join(`user:${userId}`);
        socket.join(`role:${socket.user.role}`);

        socket.on('tracking:join', async (requestId, ack) => {
            try {
                if (!mongoose.isValidObjectId(requestId)) {
                    if (typeof ack === 'function') ack({ ok: false, message: 'Invalid Request Id' });
                    return;
                }
                const reqDoc = await requestModel.findById(requestId).select('donorId receiverId volunteerId status');
                if (!reqDoc) {
                    if (typeof ack === 'function') ack({ ok: false, message: 'Request Not Found' });
                    return;
                }
                const CLOSED_STATUSES = ['Delivered', 'Completed', 'Cancelled', 'Rejected', 'Expired'];
                if (CLOSED_STATUSES.includes(reqDoc.status)) {
                    if (typeof ack === 'function') ack({ ok: false, message: 'Tracking Not Available For Closed Request' });
                    return;
                }

                const isParticipant =
                    socket.user.role === 'Admin' ||
                    reqDoc.donorId?.toString() === userId ||
                    reqDoc.receiverId?.toString() === userId ||
                    reqDoc.volunteerId?.toString() === userId;

                if (!isParticipant) {
                    if (typeof ack === 'function') ack({ ok: false, message: 'Access Denied' });
                    return;
                }

                socket.join(`tracking:${requestId}`);
                if (typeof ack === 'function') ack({ ok: true, room: `tracking:${requestId}` });
            } catch {
                if (typeof ack === 'function') ack({ ok: false, message: 'Failed to join tracking room' });
            }
        });

        socket.on('tracking:leave', (requestId) => {
            if (requestId) {
                socket.leave(`tracking:${requestId}`);
            }
        });
    });

    return ioInstance;
}

function getIO() {
    return ioInstance;
}

function revokeTrackingRoomAccess(requestId, userId = null) {
    if (!ioInstance || !requestId) return;
    const room = `tracking:${requestId.toString()}`;
    if (userId) {
        ioInstance.in(`user:${userId.toString()}`).socketsLeave(room);
    } else {
        ioInstance.in(room).socketsLeave(room);
    }
}

module.exports = {
    initSocket,
    getIO,
    revokeTrackingRoomAccess
};
