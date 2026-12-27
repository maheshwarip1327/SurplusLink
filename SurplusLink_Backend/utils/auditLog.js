const auditLogModel = require('../models/auditLogSchema');

async function recordAuditLog({
    adminId,
    action,
    targetEntity,
    targetId,
    previousValue = null,
    newValue = null,
    note = ""
}) {
    if (!adminId || !action || !targetEntity || !targetId) return null;
    try {
        return await auditLogModel.create({
            adminId,
            action,
            targetEntity,
            targetId,
            previousValue,
            newValue,
            note,
            timestamp: new Date()
        });
    } catch (err) {
        console.error("AuditLog Write Error:", err.message);
        return null;
    }
}

module.exports = { recordAuditLog };
