const userModel = require('../models/userSchema');
const resourceModel = require('../models/resourceSchema');
const requestModel = require('../models/requestSchema');
const reportModel = require('../models/reportSchema');

const RESOURCE_CATEGORIES = ['Food', 'Clothes', 'Books', 'Electronics', 'Furniture', 'Other'];

const parseDateFilter = (startDate, endDate) => {
    const range = {};
    if (startDate) {
        const start = new Date(startDate);
        if (!Number.isNaN(start.getTime())) range.$gte = start;
    }
    if (endDate) {
        const end = new Date(endDate);
        if (!Number.isNaN(end.getTime())) {
            if (typeof endDate === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(endDate.trim())) {
                end.setUTCHours(23, 59, 59, 999);
            }
            range.$lte = end;
        }
    }
    return Object.keys(range).length > 0 ? { createdAt: range } : {};
};

const getPublicImpact = async (req, res) => {
    try {
        const twelveMonthsAgo = new Date();
        twelveMonthsAgo.setUTCDate(1);
        twelveMonthsAgo.setUTCHours(0, 0, 0, 0);
        twelveMonthsAgo.setUTCMonth(twelveMonthsAgo.getUTCMonth() - 11);

        const [
            resourceAgg,
            deliveredAgg,
            categoryAgg,
            statusAgg,
            monthlyResourcesAgg,
            monthlyDeliveriesAgg,
            userCounts,
            requestStatusAgg
        ] = await Promise.all([
            resourceModel.aggregate([
                { $match: { isArchived: { $ne: true } } },
                {
                    $group: {
                        _id: null,
                        totalResources: { $sum: 1 },
                        verifiedResources: {
                            $sum: { $cond: [{ $eq: ['$verificationStatus', 'Verified'] }, 1, 0] }
                        },
                        availableResources: {
                            $sum: { $cond: [{ $eq: ['$status', 'Available'] }, 1, 0] }
                        },
                        reservedResources: {
                            $sum: { $cond: [{ $eq: ['$status', 'Reserved'] }, 1, 0] }
                        },
                        completedResources: {
                            $sum: { $cond: [{ $eq: ['$status', 'Completed'] }, 1, 0] }
                        },
                        expiredResources: {
                            $sum: { $cond: [{ $eq: ['$status', 'Expired'] }, 1, 0] }
                        },
                        totalUnitsDonated: {
                            $sum: { $ifNull: ['$totalQuantity', '$quantity'] }
                        },
                        totalUnitsAvailable: {
                            $sum: {
                                $cond: [
                                    { $eq: ['$status', 'Available'] },
                                    { $ifNull: ['$availableQuantity', '$quantity'] },
                                    0
                                ]
                            }
                        },
                        totalUnitsReserved: {
                            $sum: { $ifNull: ['$reservedQuantity', 0] }
                        },
                        totalUnitsExpired: {
                            $sum: {
                                $cond: [
                                    { $eq: ['$status', 'Expired'] },
                                    {
                                        $cond: [
                                            { $gt: [{ $ifNull: ['$expiredQuantity', 0] }, 0] },
                                            '$expiredQuantity',
                                            { $ifNull: ['$availableQuantity', '$quantity'] }
                                        ]
                                    },
                                    0
                                ]
                            }
                        }
                    }
                }
            ]),
            requestModel.aggregate([
                { $match: { status: 'Delivered' } },
                {
                    $group: {
                        _id: null,
                        completedDeliveries: { $sum: 1 },
                        totalUnitsDelivered: { $sum: '$requestedQuantity' }
                    }
                }
            ]),
            resourceModel.aggregate([
                { $match: { isArchived: { $ne: true } } },
                {
                    $group: {
                        _id: '$category',
                        count: { $sum: 1 },
                        totalUnits: { $sum: { $ifNull: ['$totalQuantity', '$quantity'] } }
                    }
                }
            ]),
            resourceModel.aggregate([
                { $match: { isArchived: { $ne: true } } },
                {
                    $group: {
                        _id: '$status',
                        count: { $sum: 1 }
                    }
                }
            ]),
            resourceModel.aggregate([
                { $match: { isArchived: { $ne: true }, createdAt: { $gte: twelveMonthsAgo } } },
                {
                    $group: {
                        _id: {
                            year: { $year: '$createdAt' },
                            month: { $month: '$createdAt' }
                        },
                        listings: { $sum: 1 },
                        unitsListed: { $sum: { $ifNull: ['$totalQuantity', '$quantity'] } }
                    }
                }
            ]),
            requestModel.aggregate([
                { $match: { status: 'Delivered', deliveredAt: { $gte: twelveMonthsAgo } } },
                {
                    $group: {
                        _id: {
                            year: { $year: '$deliveredAt' },
                            month: { $month: '$deliveredAt' }
                        },
                        deliveries: { $sum: 1 },
                        unitsDelivered: { $sum: '$requestedQuantity' }
                    }
                }
            ]),
            userModel.aggregate([
                { $match: { isActive: true } },
                { $group: { _id: '$role', count: { $sum: 1 } } }
            ]),
            requestModel.aggregate([
                { $group: { _id: '$status', count: { $sum: 1 } } }
            ])
        ]);

        const summary = resourceAgg[0] || {
            totalResources: 0,
            verifiedResources: 0,
            availableResources: 0,
            reservedResources: 0,
            completedResources: 0,
            expiredResources: 0,
            totalUnitsDonated: 0,
            totalUnitsAvailable: 0,
            totalUnitsReserved: 0,
            totalUnitsExpired: 0
        };
        const deliverySummary = deliveredAgg[0] || {
            completedDeliveries: 0,
            totalUnitsDelivered: 0
        };

        const catMap = new Map(categoryAgg.map((c) => [c._id, c]));
        const categoryBreakdown = RESOURCE_CATEGORIES.map((cat) => {
            const row = catMap.get(cat);
            return {
                category: cat,
                count: row ? row.count : 0,
                qty: row ? row.totalUnits : 0
            };
        });

        const statusMap = new Map(statusAgg.map((s) => [s._id, s.count]));
        const statusBreakdown = [
            { label: 'Available', count: statusMap.get('Available') || 0 },
            { label: 'Reserved', count: statusMap.get('Reserved') || 0 },
            { label: 'Completed', count: statusMap.get('Completed') || 0 },
            { label: 'Expired', count: statusMap.get('Expired') || 0 }
        ];

        const userMap = new Map(userCounts.map((u) => [u._id, u.count]));
        const reqMap = new Map(requestStatusAgg.map((r) => [r._id, r.count]));

        const resMonthMap = new Map(
            monthlyResourcesAgg.map((m) => [`${m._id.year}-${String(m._id.month).padStart(2, '0')}`, m])
        );
        const delMonthMap = new Map(
            monthlyDeliveriesAgg.map((m) => [`${m._id.year}-${String(m._id.month).padStart(2, '0')}`, m])
        );

        const monthlyImpact = [];
        for (let i = 11; i >= 0; i -= 1) {
            const d = new Date();
            d.setUTCDate(1);
            d.setUTCMonth(d.getUTCMonth() - i);
            const key = `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}`;
            const label = d.toLocaleString('en-US', { month: 'short', year: '2-digit', timeZone: 'UTC' });
            const rRow = resMonthMap.get(key);
            const dRow = delMonthMap.get(key);
            monthlyImpact.push({
                month: key,
                label,
                listings: rRow ? rRow.listings : 0,
                unitsListed: rRow ? rRow.unitsListed : 0,
                deliveries: dRow ? dRow.deliveries : 0,
                unitsDelivered: dRow ? dRow.unitsDelivered : 0
            });
        }

        const pendingRequests = reqMap.get('Pending') || 0;
        const activeRequests =
            pendingRequests +
            (reqMap.get('Accepted') || 0) +
            (reqMap.get('Volunteer Assigned') || 0) +
            (reqMap.get('Picked Up') || 0);

        return res.status(200).send({
            summary: {
                ...summary,
                completedDeliveries: deliverySummary.completedDeliveries,
                totalUnitsDelivered: deliverySummary.totalUnitsDelivered,
                activeDonors: userMap.get('Donor') || 0,
                activeReceivers: userMap.get('Receiver') || 0,
                activeVolunteers: userMap.get('Volunteer') || 0,
                pendingRequests,
                activeRequests
            },
            categoryBreakdown,
            statusBreakdown,
            monthlyImpact,
            generatedAt: new Date().toISOString()
        });
    } catch (err) {
        console.error('PublicImpact Error:', err.message);
        return res.status(500).send({ message: 'Server Failed To Load' });
    }
};

const getAdminAnalytics = async (req, res) => {
    try {
        const { startDate, endDate } = req.query;
        const dateFilter = parseDateFilter(startDate, endDate);

        const [
            usersByRole,
            totalUsers,
            unverifiedUsers,
            inactiveUsers,
            resourceByStatus,
            pendingVerificationCount,
            resourceTotals,
            requestsByStatus,
            reportsByStatus,
            volunteers,
            volunteerDeliveryAgg,
            monthlyDonationsAgg
        ] = await Promise.all([
            userModel.aggregate([
                { $match: { isActive: true } },
                { $group: { _id: '$role', count: { $sum: 1 } } }
            ]),
            userModel.countDocuments({}),
            userModel.countDocuments({ isVerified: false, isActive: true }),
            userModel.countDocuments({ isActive: false }),
            resourceModel.aggregate([
                { $match: { isArchived: { $ne: true }, ...dateFilter } },
                { $group: { _id: '$status', count: { $sum: 1 } } }
            ]),
            resourceModel.countDocuments({
                isArchived: { $ne: true },
                verificationStatus: 'Pending',
                ...dateFilter
            }),
            resourceModel.aggregate([
                { $match: { isArchived: { $ne: true }, ...dateFilter } },
                {
                    $group: {
                        _id: null,
                        total: { $sum: 1 },
                        totalUnits: { $sum: { $ifNull: ['$totalQuantity', '$quantity'] } }
                    }
                }
            ]),
            requestModel.aggregate([
                { $match: { ...dateFilter } },
                {
                    $group: {
                        _id: '$status',
                        count: { $sum: 1 },
                        units: { $sum: '$requestedQuantity' }
                    }
                }
            ]),
            reportModel.aggregate([
                { $match: { ...dateFilter } },
                { $group: { _id: '$status', count: { $sum: 1 } } }
            ]),
            userModel
                .find({ role: 'Volunteer' })
                .select('name city isActive isVerified isAvailable activeAssignmentsCount maxActiveDeliveries')
                .limit(50),
            requestModel.aggregate([
                { $match: { volunteerId: { $ne: null }, status: 'Delivered', ...dateFilter } },
                { $group: { _id: '$volunteerId', deliveredCount: { $sum: 1 }, unitsDelivered: { $sum: '$requestedQuantity' } } }
            ]),
            resourceModel.aggregate([
                { $match: { isArchived: { $ne: true }, ...dateFilter } },
                {
                    $group: {
                        _id: { year: { $year: '$createdAt' }, month: { $month: '$createdAt' } },
                        count: { $sum: 1 },
                        units: { $sum: { $ifNull: ['$totalQuantity', '$quantity'] } }
                    }
                },
                { $sort: { '_id.year': -1, '_id.month': -1 } },
                { $limit: 12 }
            ])
        ]);

        const roleMap = new Map(usersByRole.map((r) => [r._id, r.count]));
        const resMap = new Map(resourceByStatus.map((r) => [r._id, r.count]));
        const reqMap = new Map(requestsByStatus.map((r) => [r._id, r]));
        const repMap = new Map(reportsByStatus.map((r) => [r._id, r.count]));
        const volDelMap = new Map(volunteerDeliveryAgg.map((v) => [v._id.toString(), v]));

        const volunteerActivity = volunteers.map((v) => {
            const del = volDelMap.get(v._id.toString());
            return {
                _id: v._id,
                name: v.name,
                city: v.city,
                isActive: v.isActive,
                isVerified: v.isVerified,
                isAvailable: v.isAvailable,
                activeAssignmentsCount: v.activeAssignmentsCount || 0,
                maxActiveDeliveries: v.maxActiveDeliveries || 3,
                deliveredCount: del ? del.deliveredCount : 0,
                unitsDelivered: del ? del.unitsDelivered : 0
            };
        });

        const monthlyDonations = monthlyDonationsAgg
            .map((m) => ({
                month: `${m._id.year}-${String(m._id.month).padStart(2, '0')}`,
                count: m.count,
                units: m.units
            }))
            .reverse();

        return res.status(200).send({
            users: {
                total: totalUsers,
                activeDonors: roleMap.get('Donor') || 0,
                activeReceivers: roleMap.get('Receiver') || 0,
                activeVolunteers: roleMap.get('Volunteer') || 0,
                admins: roleMap.get('Admin') || 0,
                unverified: unverifiedUsers,
                inactive: inactiveUsers
            },
            resources: {
                total: resourceTotals[0]?.total || 0,
                totalUnits: resourceTotals[0]?.totalUnits || 0,
                available: resMap.get('Available') || 0,
                reserved: resMap.get('Reserved') || 0,
                completed: resMap.get('Completed') || 0,
                expired: resMap.get('Expired') || 0,
                pendingVerification: pendingVerificationCount
            },
            requests: {
                pending: reqMap.get('Pending')?.count || 0,
                accepted: reqMap.get('Accepted')?.count || 0,
                volunteerAssigned: reqMap.get('Volunteer Assigned')?.count || 0,
                pickedUp: reqMap.get('Picked Up')?.count || 0,
                delivered: reqMap.get('Delivered')?.count || 0,
                unitsDelivered: reqMap.get('Delivered')?.units || 0,
                rejected: reqMap.get('Rejected')?.count || 0,
                cancelled: reqMap.get('Cancelled')?.count || 0,
                expired: reqMap.get('Expired')?.count || 0
            },
            reports: {
                pending: repMap.get('Pending') || 0,
                reviewed: repMap.get('Reviewed') || 0,
                resolved: repMap.get('Resolved') || 0,
                rejected: repMap.get('Rejected') || 0
            },
            volunteerActivity,
            monthlyDonations,
            filter: { startDate: startDate || null, endDate: endDate || null },
            generatedAt: new Date().toISOString()
        });
    } catch (err) {
        console.error('AdminAnalytics Error:', err.message);
        return res.status(500).send({ message: 'Server Failed To Load' });
    }
};

module.exports = {
    getPublicImpact,
    getAdminAnalytics
};
