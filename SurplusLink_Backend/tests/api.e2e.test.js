const test = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');
const mongoose = require('mongoose');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const { io: Client } = require('socket.io-client');

const testUri = process.env.TEST_MONGO_URI || 'mongodb://localhost:27017/SurplusLink_Test';
const parsedTestDbName = testUri.split('?')[0].split('/').pop();
if (!parsedTestDbName || !/test/i.test(parsedTestDbName) || parsedTestDbName.toLowerCase() === 'surpluslink') {
    throw new Error(`Unsafe test database name "${parsedTestDbName}". Tests must run only against a dedicated test database.`);
}
process.env.MONGO_URI = testUri;
process.env.secret_key = process.env.secret_key || 'test_secret_key_for_surpluslink_e2e';
process.env.CORS_ORIGIN = 'http://localhost:5173';
process.env.NODE_ENV = 'test';
process.env.DISABLE_RATE_LIMIT_FOR_TESTS = 'true';

const app = require('../app');
const connectDb = require('../config/db');
const { initSocket } = require('../config/socket');
const userModel = require('../models/userSchema');
const resourceModel = require('../models/resourceSchema');
const requestModel = require('../models/requestSchema');
const notificationModel = require('../models/notificationSchema');
const reportModel = require('../models/reportSchema');

let server;
let baseUrl;
let adminUser;
let adminToken;
let donorToken;
let receiver1Token;
let receiver2User;
let receiver2Token;
let volunteer1User;
let volunteer1Token;
let volunteer2User;

const apiCall = async (path, { method = 'GET', token = null, body = null } = {}) => {
    const headers = { 'Content-Type': 'application/json' };
    if (token) headers.Authorization = `Bearer ${token}`;
    const res = await fetch(`${baseUrl}${path}`, {
        method,
        headers,
        body: body ? JSON.stringify(body) : undefined
    });
    const data = await res.json();
    return { status: res.status, data };
};

test.before(async () => {
    await connectDb();
    await Promise.all([
        userModel.deleteMany({}),
        resourceModel.deleteMany({}),
        requestModel.deleteMany({}),
        notificationModel.deleteMany({}),
        reportModel.deleteMany({})
    ]);

    const hashed = await bcrypt.hash('Password@123', 10);
    adminUser = await userModel.create({
        name: 'Steward Admin',
        age: 35,
        email: 'admin.test@surpluslink.org',
        password: hashed,
        role: 'Admin',
        address: '1 Civic Hub',
        city: 'Chennai',
        state: 'Tamil Nadu',
        phone: '9000000001',
        pincode: '600001',
        isVerified: true,
        isActive: true
    });
    adminToken = jwt.sign({ id: adminUser._id, role: 'Admin', email: adminUser.email }, process.env.secret_key, { expiresIn: '1d' });

    receiver2User = await userModel.create({
        name: 'Second Shelter',
        age: 30,
        email: 'receiver2.test@surpluslink.org',
        password: hashed,
        role: 'Receiver',
        address: '22 Adyar Ave',
        city: 'Chennai',
        state: 'Tamil Nadu',
        phone: '9000000004',
        pincode: '600020',
        isVerified: true,
        isActive: true
    });
    receiver2Token = jwt.sign({ id: receiver2User._id, role: 'Receiver', email: receiver2User.email }, process.env.secret_key, { expiresIn: '1d' });

    volunteer1User = await userModel.create({
        name: 'Courier One',
        age: 26,
        email: 'vol1.test@surpluslink.org',
        password: hashed,
        role: 'Volunteer',
        address: '5 Mylapore Rd',
        city: 'Chennai',
        state: 'Tamil Nadu',
        phone: '9000000005',
        pincode: '600004',
        isVerified: false,
        isActive: true
    });
    volunteer1Token = jwt.sign({ id: volunteer1User._id, role: 'Volunteer', email: volunteer1User.email }, process.env.secret_key, { expiresIn: '1d' });

    volunteer2User = await userModel.create({
        name: 'Courier Two',
        age: 28,
        email: 'vol2.test@surpluslink.org',
        password: hashed,
        role: 'Volunteer',
        address: '8 Guindy Rd',
        city: 'Chennai',
        state: 'Tamil Nadu',
        phone: '9000000006',
        pincode: '600032',
        isVerified: true,
        isActive: true
    });

    server = http.createServer(app);
    initSocket(server, app.corsOptions);
    await new Promise((resolve) => server.listen(0, resolve));
    const addr = server.address();
    baseUrl = `http://127.0.0.1:${addr.port}`;
});

test.after(async () => {
    if (server) {
        await new Promise((resolve) => server.close(resolve));
    }
    await mongoose.connection.dropDatabase();
    await mongoose.connection.close();
});

test('1. Registration, Login, Auth Guards & Expired JWT', async () => {
    // Reject invalid Admin registration
    const badRole = await apiCall('/api/users/register', {
        method: 'POST',
        body: {
            name: 'Fake Admin',
            age: 25,
            email: 'fakeadmin@surpluslink.org',
            password: 'Password@123',
            role: 'Admin',
            address: '1 Rd',
            city: 'Chennai',
            state: 'TN',
            phone: '9000000099',
            pincode: '600001'
        }
    });
    assert.equal(badRole.status, 400);

    // Register Donor & Receiver
    const regDonor = await apiCall('/api/users/register', {
        method: 'POST',
        body: {
            name: 'Aarav Bakery',
            age: 32,
            email: 'donor.test@surpluslink.org',
            password: 'Password@123',
            role: 'Donor',
            address: '42 Cathedral Rd',
            city: 'Chennai',
            state: 'Tamil Nadu',
            phone: '9000000002',
            pincode: '600006',
            location: { latitude: 13.0524, longitude: 80.2508 }
        }
    });
    assert.equal(regDonor.status, 201);

    const regRec = await apiCall('/api/users/register', {
        method: 'POST',
        body: {
            name: 'Nila Shelter',
            age: 29,
            email: 'receiver1.test@surpluslink.org',
            password: 'Password@123',
            role: 'Receiver',
            address: '18 Besant Nagar',
            city: 'Chennai',
            state: 'Tamil Nadu',
            phone: '9000000003',
            pincode: '600090',
            location: { latitude: 13.0002, longitude: 80.2668 }
        }
    });
    assert.equal(regRec.status, 201);

    // Login Donor & Receiver
    const loginDonor = await apiCall('/api/users/login', {
        method: 'POST',
        body: { email: 'donor.test@surpluslink.org', password: 'Password@123' }
    });
    assert.equal(loginDonor.status, 200);
    assert.ok(loginDonor.data.Token);
    donorToken = loginDonor.data.Token;

    const loginRec = await apiCall('/api/users/login', {
        method: 'POST',
        body: { email: 'receiver1.test@surpluslink.org', password: 'Password@123' }
    });
    assert.equal(loginRec.status, 200);
    receiver1Token = loginRec.data.Token;

    // Missing token & expired token
    const noAuth = await apiCall('/api/users/me');
    assert.equal(noAuth.status, 401);

    const expiredToken = jwt.sign({ id: adminUser._id, role: 'Admin', email: adminUser.email }, process.env.secret_key, { expiresIn: '-10s' });
    const expRes = await apiCall('/api/users/me', { token: expiredToken });
    assert.equal(expRes.status, 401);
});

test('2. Profile Management & Password Change', async () => {
    const me = await apiCall('/api/users/me', { token: receiver1Token });
    assert.equal(me.status, 200);
    assert.equal(me.data.password, undefined);

    // Attempt privilege escalation on profile update -> role must stay Receiver
    const upd = await apiCall('/api/users/me', {
        method: 'PATCH',
        token: receiver1Token,
        body: { city: 'Chennai', role: 'Admin', isVerified: true }
    });
    assert.equal(upd.status, 200);
    assert.equal(upd.data.data.role, 'Receiver');

    // Change password
    const chg = await apiCall('/api/users/change-password', {
        method: 'PATCH',
        token: receiver1Token,
        body: { currentPassword: 'Password@123', newPassword: 'NewPassword@123' }
    });
    assert.equal(chg.status, 200);
});

test('3. Admin User Management & Verification', async () => {
    const list = await apiCall('/api/admin/users?role=Donor&page=1&limit=10', { token: adminToken });
    assert.equal(list.status, 200);
    assert.equal(list.data.data.length, 1);
    const donorId = list.data.data[0]._id;

    // Prevent Admin modifying own active status
    const selfMod = await apiCall(`/api/admin/users/${adminUser._id}/active`, {
        method: 'PATCH',
        token: adminToken,
        body: { isActive: false }
    });
    assert.equal(selfMod.status, 400);

    // Verify Donor and Volunteer1
    const vDonor = await apiCall(`/api/admin/users/${donorId}/verify`, {
        method: 'PATCH',
        token: adminToken,
        body: { isVerified: true }
    });
    assert.equal(vDonor.status, 200);

    const vVol = await apiCall(`/api/admin/users/${volunteer1User._id}/verify`, {
        method: 'PATCH',
        token: adminToken,
        body: { isVerified: true }
    });
    assert.equal(vVol.status, 200);
});

test('4. Resource CRUD, Filtering, Matching, Partial & Concurrent Allocation, Restoration', async () => {
    const future = new Date(Date.now() + 72 * 3600 * 1000).toISOString();
    const addRes = await apiCall('/api/resources', {
        method: 'POST',
        token: donorToken,
        body: {
            title: 'Fresh Sourdough Loaves',
            description: '50 Kg freshly baked loaves',
            category: 'Food',
            quantity: 50,
            unit: 'Kg',
            district: 'Chennai',
            city: 'Chennai',
            area: 'Gopalapuram',
            expiryDate: future
        }
    });
    assert.equal(addRes.status, 201);
    const resourceId = addRes.data.data._id;
    assert.equal(addRes.data.data.availableQuantity, 50);

    // Admin verifies resource
    const verRes = await apiCall(`/api/admin/resources/${resourceId}/verify`, {
        method: 'PATCH',
        token: adminToken,
        body: { verificationStatus: 'Verified' }
    });
    assert.equal(verRes.status, 200);

    // Search & filter with pagination
    const searchRes = await apiCall('/api/resources?search=Sourdough&category=Food&page=1&limit=5', { token: receiver1Token });
    assert.equal(searchRes.status, 200);
    assert.equal(searchRes.data.data.length, 1);

    // Automatic Donor Matching
    const matchRes = await apiCall('/api/requests/match', {
        method: 'POST',
        token: receiver1Token,
        body: { category: 'Food', requestedQuantity: 20, city: 'Chennai' }
    });
    assert.equal(matchRes.status, 200);
    assert.ok(matchRes.data.count >= 1);
    assert.ok(typeof matchRes.data.matches[0].distanceKm === 'number');

    // Receiver 1 requests 20 Kg (partial allocation)
    const req1 = await apiCall('/api/requests', {
        method: 'POST',
        token: receiver1Token,
        body: { resourceId, requestedQuantity: 20, message: 'Dinner service' }
    });
    assert.equal(req1.status, 201);
    const req1Id = req1.data.data._id;

    // Donor accepts 20 Kg -> 30 Kg remains Available!
    const acc1 = await apiCall(`/api/requests/${req1Id}/Accepted`, { method: 'PATCH', token: donorToken });
    assert.equal(acc1.status, 200);

    const resAfterAcc1 = await apiCall(`/api/resources/${resourceId}`, { token: donorToken });
    assert.equal(resAfterAcc1.data.availableQuantity, 30);
    assert.equal(resAfterAcc1.data.reservedQuantity, 20);
    assert.equal(resAfterAcc1.data.status, 'Available');

    // Receiver 2 requests 25 Kg; Receiver 1 cancels -> restores 20 Kg -> 50 Kg available
    const req2 = await apiCall('/api/requests', {
        method: 'POST',
        token: receiver2Token,
        body: { resourceId, requestedQuantity: 25, message: 'Morning shelter' }
    });
    assert.equal(req2.status, 201);
    const req2Id = req2.data.data._id;

    const cancel1 = await apiCall(`/api/requests/${req1Id}/cancel`, { method: 'PATCH', token: receiver1Token });
    assert.equal(cancel1.status, 200);

    const resAfterCancel = await apiCall(`/api/resources/${resourceId}`, { token: donorToken });
    assert.equal(resAfterCancel.data.availableQuantity, 50);
    assert.equal(resAfterCancel.data.reservedQuantity, 0);

    // Concurrent acceptance test: create a 30 Kg request from Receiver 1 while Receiver 2 has 25 Kg Pending (total 55 > 50)
    const req3 = await apiCall('/api/requests', {
        method: 'POST',
        token: receiver1Token,
        body: { resourceId, requestedQuantity: 30, message: 'Urgent batch' }
    });
    assert.equal(req3.status, 201);
    const req3Id = req3.data.data._id;

    const [cA, cB] = await Promise.all([
        apiCall(`/api/requests/${req2Id}/Accepted`, { method: 'PATCH', token: donorToken }),
        apiCall(`/api/requests/${req3Id}/Accepted`, { method: 'PATCH', token: donorToken })
    ]);
    const successes = [cA, cB].filter((r) => r.status === 200);
    const failures = [cA, cB].filter((r) => r.status !== 200);
    assert.equal(successes.length, 1);
    assert.equal(failures.length, 1);

    const acceptedReqId = successes[0].data.data._id;
    const resAfterRace = await apiCall(`/api/resources/${resourceId}`, { token: donorToken });
    assert.ok(resAfterRace.data.availableQuantity >= 0);

    // Save acceptedReqId on global for next test
    global.__activeRequestId = acceptedReqId;
});

test('5. Volunteer Assignment, Socket.IO Notifications, Live GPS Tracking & Delivery Closure', async () => {
    const requestId = global.__activeRequestId;

    // Connect Socket.IO as Receiver1 & verify unauthorized socket fails
    const badSocket = Client(baseUrl, { auth: { token: 'invalid.token.here' }, transports: ['websocket'] });
    await new Promise((resolve) => {
        badSocket.on('connect_error', (err) => {
            assert.ok(err.message.includes('Unauthorized'));
            badSocket.close();
            resolve();
        });
    });

    const volSocket = Client(baseUrl, { auth: { token: volunteer1Token }, transports: ['websocket'] });
    await new Promise((resolve) => volSocket.on('connect', resolve));

    const notifPromise = new Promise((resolve) => {
        volSocket.once('notification:new', (payload) => resolve(payload));
    });

    // Assign Volunteer1
    const assign1 = await apiCall(`/api/admin/requests/${requestId}/assign/${volunteer1User._id}`, {
        method: 'PATCH',
        token: adminToken
    });
    assert.equal(assign1.status, 200);
    assert.equal(assign1.data.data.status, 'Volunteer Assigned');

    const notif = await notifPromise;
    assert.equal(notif.type, 'VOLUNTEER_ASSIGNED');

    // Prevent assigning same volunteer twice
    const dupAssign = await apiCall(`/api/admin/requests/${requestId}/assign/${volunteer1User._id}`, {
        method: 'PATCH',
        token: adminToken
    });
    assert.equal(dupAssign.status, 400);

    // Reassign to Volunteer2 and back to Volunteer1
    const reassign = await apiCall(`/api/admin/requests/${requestId}/assign/${volunteer2User._id}`, {
        method: 'PATCH',
        token: adminToken,
        body: { reason: 'Closer to pickup' }
    });
    assert.equal(reassign.status, 200);

    // Join tracking room as Admin & update GPS location as Volunteer2
    const admSocket = Client(baseUrl, { auth: { token: adminToken }, transports: ['websocket'] });
    await new Promise((resolve) => admSocket.on('connect', resolve));
    await new Promise((resolve) => {
        admSocket.emit('tracking:join', requestId, (ack) => {
            assert.equal(ack.ok, true);
            resolve();
        });
    });

    const gpsEventPromise = new Promise((resolve) => {
        admSocket.once('tracking:update', (payload) => resolve(payload));
    });

    const vol2Token = jwt.sign({ id: volunteer2User._id, role: 'Volunteer', email: volunteer2User.email }, process.env.secret_key, { expiresIn: '1d' });
    const badCoord = await apiCall(`/api/volunteer/requests/${requestId}/location`, {
        method: 'PATCH',
        token: vol2Token,
        body: { latitude: 120, longitude: 80 }
    });
    assert.equal(badCoord.status, 400);

    const goodCoord = await apiCall(`/api/volunteer/requests/${requestId}/location`, {
        method: 'PATCH',
        token: vol2Token,
        body: { latitude: 13.0418, longitude: 80.2341 }
    });
    assert.equal(goodCoord.status, 200);

    const gpsPayload = await gpsEventPromise;
    assert.equal(gpsPayload.latitude, 13.0418);
    assert.ok(typeof gpsPayload.distanceKm === 'number');

    // Cannot mark Delivered before Pickup
    const earlyDeliver = await apiCall(`/api/volunteer/requests/${requestId}/delivery`, {
        method: 'PATCH',
        token: vol2Token
    });
    assert.equal(earlyDeliver.status, 400);

    // Mark Pickup then Delivery
    const pickup = await apiCall(`/api/volunteer/requests/${requestId}/pickup`, {
        method: 'PATCH',
        token: vol2Token
    });
    assert.equal(pickup.status, 200);
    assert.equal(pickup.data.data.status, 'Picked Up');

    const deliver = await apiCall(`/api/volunteer/requests/${requestId}/delivery`, {
        method: 'PATCH',
        token: vol2Token
    });
    assert.equal(deliver.status, 200);
    assert.equal(deliver.data.data.status, 'Delivered');

    // Tracking stops after delivery
    const trackAfter = await apiCall(`/api/requests/${requestId}/tracking`, { token: adminToken });
    assert.equal(trackAfter.status, 200);
    assert.equal(trackAfter.data.isActive, false);

    // Notification history & mark read
    const notifList = await apiCall('/api/notifications', { token: volunteer1Token });
    assert.equal(notifList.status, 200);
    assert.ok(notifList.data.data.length >= 1);

    const markOne = await apiCall(`/api/notifications/${notifList.data.data[0]._id}/read`, {
        method: 'PATCH',
        token: volunteer1Token
    });
    assert.equal(markOne.status, 200);
    assert.equal(markOne.data.data.isRead, true);

    volSocket.close();
    admSocket.close();
});

test('6. Forgot/Reset Password, Refresh Token, NoSQL Sanitization & Unexpected Fields', async () => {
    const crypto = require('crypto');

    // Refresh token
    const refreshed = await apiCall('/api/users/refresh-token', { method: 'POST', token: donorToken });
    assert.equal(refreshed.status, 200);
    assert.ok(refreshed.data.Token);

    // Reject unexpected fields on login
    const extraField = await apiCall('/api/users/login', {
        method: 'POST',
        body: { email: 'donor.test@surpluslink.org', password: 'Password@123', role: 'Admin' }
    });
    assert.equal(extraField.status, 400);

    // NoSQL $-operator sanitization on query/body
    const nosqlQuery = await apiCall('/api/resources?city[$ne]=Chennai', { token: receiver1Token });
    assert.equal(nosqlQuery.status, 200);

    // Forgot password accurately reports unconfigured SMTP instead of falsely claiming email sent
    const forgot = await apiCall('/api/users/forgot-password', {
        method: 'POST',
        body: { email: 'receiver2.test@surpluslink.org' }
    });
    assert.equal(forgot.status, 503);
    assert.equal(forgot.data.emailSent, false);
    assert.equal(forgot.data.reason, 'SMTP_NOT_CONFIGURED');
    assert.equal(forgot.data.token, undefined);

    // Simulate user receiving raw token (set known hash in DB to test /reset-password)
    const rawReset = 'known-test-reset-token-32bytes-hex';
    const hash = crypto.createHash('sha256').update(rawReset).digest('hex');
    await userModel.findByIdAndUpdate(receiver2User._id, {
        resetPasswordTokenHash: hash,
        resetPasswordExpiresAt: new Date(Date.now() + 10 * 60 * 1000)
    });

    const resetOk = await apiCall('/api/users/reset-password', {
        method: 'POST',
        body: { token: rawReset, newPassword: 'ResetPassword@99' }
    });
    assert.equal(resetOk.status, 200);
});

test('7. Donor Reject-After-Accept, Deactivate Resource, Volunteer Availability & Expiry Scheduler', async () => {
    const { processExpiredResources } = require('../utils/expiryScheduler');

    // Create new 30 Kg resource and verify it
    const future = new Date(Date.now() + 48 * 3600 * 1000).toISOString();
    const resAdd = await apiCall('/api/resources', {
        method: 'POST',
        token: donorToken,
        body: {
            title: 'Rice Bags Batch',
            description: '30 Kg rice bags',
            category: 'Food',
            quantity: 30,
            unit: 'Kg',
            district: 'Chennai',
            city: 'Chennai',
            area: 'Adyar',
            expiryDate: future
        }
    });
    assert.equal(resAdd.status, 201);
    const resId = resAdd.data.data._id;

    await apiCall(`/api/admin/resources/${resId}/verify`, {
        method: 'PATCH',
        token: adminToken,
        body: { verificationStatus: 'Verified' }
    });

    // Receiver1 requests 15 Kg -> Donor accepts -> Donor rejects after acceptance -> stock restored to 30
    const r1 = await apiCall('/api/requests', {
        method: 'POST',
        token: receiver1Token,
        body: { resourceId: resId, requestedQuantity: 15 }
    });
    assert.equal(r1.status, 201);
    const r1Id = r1.data.data._id;

    await apiCall(`/api/requests/${r1Id}/Accepted`, { method: 'PATCH', token: donorToken });
    const rejAfterAcc = await apiCall(`/api/requests/${r1Id}/Rejected`, { method: 'PATCH', token: donorToken });
    assert.equal(rejAfterAcc.status, 200);

    const resRestored = await apiCall(`/api/resources/${resId}`, { token: donorToken });
    assert.equal(resRestored.data.availableQuantity, 30);
    assert.equal(resRestored.data.reservedQuantity, 0);

    // Volunteer availability: Volunteer1 marks offline -> Admin assignment blocked
    const setOffline = await apiCall('/api/volunteer/availability', {
        method: 'PATCH',
        token: volunteer1Token,
        body: { isAvailable: false }
    });
    assert.equal(setOffline.status, 200);

    const r2 = await apiCall('/api/requests', {
        method: 'POST',
        token: receiver2Token,
        body: { resourceId: resId, requestedQuantity: 10 }
    });
    const r2Id = r2.data.data._id;
    await apiCall(`/api/requests/${r2Id}/Accepted`, { method: 'PATCH', token: donorToken });

    const assignOffline = await apiCall(`/api/admin/requests/${r2Id}/assign/${volunteer1User._id}`, {
        method: 'PATCH',
        token: adminToken
    });
    assert.equal(assignOffline.status, 400);

    // Deactivate resource with pending request -> pending request cancelled
    const r3 = await apiCall('/api/requests', {
        method: 'POST',
        token: receiver1Token,
        body: { resourceId: resId, requestedQuantity: 5 }
    });
    assert.equal(r3.status, 201);

    // Cancel r2 first so reservedQuantity returns to 0
    await apiCall(`/api/requests/${r2Id}/cancel`, { method: 'PATCH', token: receiver2Token });

    const deact = await apiCall(`/api/resources/${resId}/deactivate`, { method: 'PATCH', token: donorToken });
    assert.equal(deact.status, 200);
    assert.equal(deact.data.data.isActive, false);

    // Expiry scheduler test: force an already-past expiryDate directly in DB and run processExpiredResources()
    const expRes = await resourceModel.create({
        title: 'Expiring Milk Packets',
        description: 'Milk packets',
        category: 'Food',
        quantity: 10,
        unit: 'Packets',
        district: 'Chennai',
        city: 'Chennai',
        area: 'Adyar',
        expiryDate: new Date(Date.now() - 60 * 1000),
        verificationStatus: 'Verified',
        status: 'Available',
        donorId: (await userModel.findOne({ email: 'donor.test@surpluslink.org' }))._id
    });
    await requestModel.create({
        resourceId: expRes._id,
        receiverId: receiver2User._id,
        donorId: expRes.donorId,
        requestedQuantity: 5,
        status: 'Pending'
    });

    const processed1 = await processExpiredResources();
    assert.equal(processed1, 1);
    const processed2 = await processExpiredResources();
    assert.equal(processed2, 0); // never double-processes
});

test('8. Report Transitions, Audit Logs, Image Upload Validation & Health Endpoints', async () => {
    const anyRes = await resourceModel.findOne({});

    // Invalid report reason rejected
    const badReason = await apiCall('/api/reports', {
        method: 'POST',
        token: receiver1Token,
        body: { resourceId: anyRes._id, reason: 'Invalid Reason XYZ' }
    });
    assert.equal(badReason.status, 400);

    // Valid report
    const goodReport = await apiCall('/api/reports', {
        method: 'POST',
        token: receiver1Token,
        body: { resourceId: anyRes._id, reason: 'Expired or Spoiled Item', description: 'Past use-by date' }
    });
    assert.equal(goodReport.status, 201);
    const repId = goodReport.data.data._id;

    // Resolve report with notes, then verify invalid Resolved -> Reviewed transition fails
    const resolved = await apiCall(`/api/admin/reports/${repId}`, {
        method: 'PATCH',
        token: adminToken,
        body: { status: 'Resolved', resolutionNotes: 'Listing marked expired' }
    });
    assert.equal(resolved.status, 200);
    assert.equal(resolved.data.data.resolutionNotes, 'Listing marked expired');

    const badTransition = await apiCall(`/api/admin/reports/${repId}`, {
        method: 'PATCH',
        token: adminToken,
        body: { status: 'Reviewed' }
    });
    assert.equal(badTransition.status, 400);

    // Admin audit logs
    const logs = await apiCall('/api/admin/audit-logs?page=1&limit=10', { token: adminToken });
    assert.equal(logs.status, 200);
    assert.ok(logs.data.data.length >= 1);

    // Non-admin cannot view audit logs
    const forbiddenLogs = await apiCall('/api/admin/audit-logs', { token: receiver1Token });
    assert.equal(forbiddenLogs.status, 403);

    // Image upload validation: reject .txt executable/non-image
    const badForm = new FormData();
    badForm.append('image', new Blob(['hello'], { type: 'text/plain' }), 'evil.txt');
    const badUpload = await fetch(`${baseUrl}/api/users/profile/image`, {
        method: 'PATCH',
        headers: { Authorization: `Bearer ${receiver1Token}` },
        body: badForm
    });
    assert.equal(badUpload.status, 400);

    // Valid PNG upload & file cleanup
    const fs = require('fs');
    const path = require('path');
    const { UPLOAD_DIR } = require('../middlewares/upload');
    const pngBytes = Buffer.from([
        0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a,
        0x00, 0x00, 0x00, 0x0d, 0x49, 0x48, 0x44, 0x52,
        0x00, 0x00, 0x00, 0x01, 0x00, 0x00, 0x00, 0x01,
        0x08, 0x02, 0x00, 0x00, 0x00, 0x90, 0x77, 0x53, 0xde
    ]);
    const goodForm = new FormData();
    goodForm.append('image', new Blob([pngBytes], { type: 'image/png' }), 'avatar.png');
    const goodUpload = await fetch(`${baseUrl}/api/users/profile/image`, {
        method: 'PATCH',
        headers: { Authorization: `Bearer ${receiver1Token}` },
        body: goodForm
    });
    assert.equal(goodUpload.status, 200);
    const uploadedData = await goodUpload.json();
    assert.ok(uploadedData.data.profileImage.startsWith('/uploads/images/'));
    const savedFile = path.join(UPLOAD_DIR, path.basename(uploadedData.data.profileImage));
    assert.equal(fs.existsSync(savedFile), true);
    fs.unlinkSync(savedFile);

    // Health & Readiness endpoints
    const health = await apiCall('/api/health');
    assert.equal(health.status, 200);
    assert.equal(health.data.status, 'ok');

    const ready = await apiCall('/api/health/ready');
    assert.equal(ready.status, 200);
    assert.equal(ready.data.database, 'connected');
});

test('9. Privacy Stripping, Magic-Byte Upload Rejection, Socket Eviction, Since Filter & Cascading Deactivation', async () => {
    // 1. Spoofed .png (text bytes with image/png mime) rejected by magic-byte check
    const spoofForm = new FormData();
    spoofForm.append('image', new Blob(['#!/bin/sh\necho pwned'], { type: 'image/png' }), 'evil.png');
    const spoofRes = await fetch(`${baseUrl}/api/users/profile/image`, {
        method: 'PATCH',
        headers: { Authorization: `Bearer ${receiver1Token}` },
        body: spoofForm
    });
    assert.equal(spoofRes.status, 400);

    // 2. Non-Admin GET /api/resources strips donorId.location, email, phone
    const future = new Date(Date.now() + 72 * 3600 * 1000).toISOString();
    const resAdd = await apiCall('/api/resources', {
        method: 'POST',
        token: donorToken,
        body: {
            title: 'Privacy Check Batch',
            description: '20 Kg apples',
            category: 'Food',
            quantity: 20,
            unit: 'Kg',
            district: 'Chennai',
            city: 'Chennai',
            area: 'Adyar',
            expiryDate: future
        }
    });
    assert.equal(resAdd.status, 201);
    const resId = resAdd.data.data._id;

    await apiCall(`/api/admin/resources/${resId}/verify`, {
        method: 'PATCH',
        token: adminToken,
        body: { verificationStatus: 'Verified' }
    });

    const pubList = await apiCall('/api/resources?search=Privacy%20Check&page=1&limit=5', { token: receiver1Token });
    assert.equal(pubList.status, 200);
    const listedDonor = pubList.data.data[0].donorId;
    assert.equal(listedDonor.location, undefined);
    assert.equal(listedDonor.email, undefined);
    assert.equal(listedDonor.phone, undefined);

    // 3. Socket eviction when Volunteer1 is reassigned away
    await apiCall('/api/volunteer/availability', {
        method: 'PATCH',
        token: volunteer1Token,
        body: { isAvailable: true }
    });

    const reqCreated = await apiCall('/api/requests', {
        method: 'POST',
        token: receiver1Token,
        body: { resourceId: resId, requestedQuantity: 10 }
    });
    const reqId = reqCreated.data.data._id;
    await apiCall(`/api/requests/${reqId}/Accepted`, { method: 'PATCH', token: donorToken });
    await apiCall(`/api/admin/requests/${reqId}/assign/${volunteer1User._id}`, {
        method: 'PATCH',
        token: adminToken
    });

    const vol1Sock = Client(baseUrl, { auth: { token: volunteer1Token }, transports: ['websocket'] });
    await new Promise((resolve) => vol1Sock.on('connect', resolve));
    await new Promise((resolve) => {
        vol1Sock.emit('tracking:join', reqId, (ack) => {
            assert.equal(ack.ok, true);
            resolve();
        });
    });

    let leakedUpdate = false;
    vol1Sock.on('tracking:update', () => {
        leakedUpdate = true;
    });

    // Reassign to Volunteer2 -> Volunteer1 must be evicted from tracking room
    await apiCall(`/api/admin/requests/${reqId}/assign/${volunteer2User._id}`, {
        method: 'PATCH',
        token: adminToken,
        body: { reason: 'Shift change' }
    });

    const vol2Token = jwt.sign({ id: volunteer2User._id, role: 'Volunteer', email: volunteer2User.email }, process.env.secret_key, { expiresIn: '1d' });
    await apiCall(`/api/volunteer/requests/${reqId}/location`, {
        method: 'PATCH',
        token: vol2Token,
        body: { latitude: 13.05, longitude: 80.25 }
    });

    await new Promise((resolve) => setTimeout(resolve, 80));
    assert.equal(leakedUpdate, false);
    vol1Sock.close();

    // 4. Notification since filter recovery
    const futureSince = new Date(Date.now() + 60 * 1000).toISOString();
    const emptySince = await apiCall(`/api/notifications?since=${encodeURIComponent(futureSince)}`, { token: receiver1Token });
    assert.equal(emptySince.status, 200);
    assert.equal(emptySince.data.data.length, 0);

    // 5. Cascading Donor deactivation hides unreserved Available resource & cancels Pending request
    const res2Add = await apiCall('/api/resources', {
        method: 'POST',
        token: donorToken,
        body: {
            title: 'Cascade Check Batch',
            description: '10 Kg grains',
            category: 'Food',
            quantity: 10,
            unit: 'Kg',
            district: 'Chennai',
            city: 'Chennai',
            area: 'Adyar',
            expiryDate: future
        }
    });
    const res2Id = res2Add.data.data._id;
    await apiCall(`/api/admin/resources/${res2Id}/verify`, {
        method: 'PATCH',
        token: adminToken,
        body: { verificationStatus: 'Verified' }
    });
    const pendingReq = await apiCall('/api/requests', {
        method: 'POST',
        token: receiver2Token,
        body: { resourceId: res2Id, requestedQuantity: 5 }
    });
    const pendingReqId = pendingReq.data.data._id;

    const donorUser = await userModel.findOne({ email: 'donor.test@surpluslink.org' });
    const deactDonor = await apiCall(`/api/admin/users/${donorUser._id}/active`, {
        method: 'PATCH',
        token: adminToken,
        body: { isActive: false }
    });
    assert.equal(deactDonor.status, 200);

    const res2After = await resourceModel.findById(res2Id);
    assert.equal(res2After.isActive, false);
    const reqAfter = await requestModel.findById(pendingReqId);
    assert.equal(reqAfter.status, 'Cancelled');
});

test('10. Quantity Guard, Concurrent Duplicate Request, Soft Archival, Expiry With Accepted/Assigned & Concurrent Volunteer Capacity', async () => {
    const { processExpiredResources } = require('../utils/expiryScheduler');

    // Reactivate donor for test 10
    const donorUser = await userModel.findOne({ email: 'donor.test@surpluslink.org' });
    await apiCall(`/api/admin/users/${donorUser._id}/active`, {
        method: 'PATCH',
        token: adminToken,
        body: { isActive: true }
    });

    const future = new Date(Date.now() + 48 * 3600 * 1000).toISOString();
    const addR = await apiCall('/api/resources', {
        method: 'POST',
        token: donorToken,
        body: {
            title: 'Test 10 Inventory Batch',
            description: '20 Kg lentils',
            category: 'Food',
            quantity: 20,
            unit: 'Kg',
            district: 'Chennai',
            city: 'Chennai',
            area: 'Adyar',
            expiryDate: future
        }
    });
    assert.equal(addR.status, 201);
    const resId = addR.data.data._id;

    // 1. Direct modification of availableQuantity/totalQuantity/reservedQuantity rejected
    const badQtyPatch = await apiCall(`/api/resources/${resId}`, {
        method: 'PATCH',
        token: donorToken,
        body: { availableQuantity: 999, totalQuantity: 999 }
    });
    assert.equal(badQtyPatch.status, 400);

    await apiCall(`/api/admin/resources/${resId}/verify`, {
        method: 'PATCH',
        token: adminToken,
        body: { verificationStatus: 'Verified' }
    });

    // 2. Concurrent duplicate active requests from same receiver -> only 1 succeeds
    const [dupA, dupB] = await Promise.all([
        apiCall('/api/requests', {
            method: 'POST',
            token: receiver1Token,
            body: { resourceId: resId, requestedQuantity: 5 }
        }),
        apiCall('/api/requests', {
            method: 'POST',
            token: receiver1Token,
            body: { resourceId: resId, requestedQuantity: 5 }
        })
    ]);
    assert.equal([dupA, dupB].filter((r) => r.status === 201).length, 1);
    assert.equal([dupA, dupB].filter((r) => r.status === 400).length, 1);

    const reqId = (dupA.status === 201 ? dupA : dupB).data.data._id;
    await apiCall(`/api/requests/${reqId}/Accepted`, { method: 'PATCH', token: donorToken });

    // 3. Concurrent volunteer capacity guard (set maxActiveDeliveries = 1 on volunteer1)
    await userModel.findByIdAndUpdate(volunteer1User._id, {
        activeAssignmentsCount: 0,
        maxActiveDeliveries: 1,
        isAvailable: true
    });

    const r2Req = await apiCall('/api/requests', {
        method: 'POST',
        token: receiver2Token,
        body: { resourceId: resId, requestedQuantity: 5 }
    });
    const req2Id = r2Req.data.data._id;
    await apiCall(`/api/requests/${req2Id}/Accepted`, { method: 'PATCH', token: donorToken });

    const [capA, capB] = await Promise.all([
        apiCall(`/api/admin/requests/${reqId}/assign/${volunteer1User._id}`, { method: 'PATCH', token: adminToken }),
        apiCall(`/api/admin/requests/${req2Id}/assign/${volunteer1User._id}`, { method: 'PATCH', token: adminToken })
    ]);
    assert.equal([capA, capB].filter((r) => r.status === 200).length, 1);
    assert.equal([capA, capB].filter((r) => r.status === 400).length, 1);

    // 4. Expiry handling when resource has Volunteer Assigned / Accepted requests -> restores reservedQuantity & volunteer count
    await resourceModel.findByIdAndUpdate(resId, { expiryDate: new Date(Date.now() - 1000) });
    const expiredCount = await processExpiredResources();
    assert.equal(expiredCount, 1);

    const resAfterExp = await resourceModel.findById(resId);
    assert.equal(resAfterExp.status, 'Expired');
    assert.equal(resAfterExp.reservedQuantity, 0);
    assert.equal(resAfterExp.availableQuantity, 0);
    assert.equal(resAfterExp.quantity, 0);
    assert.equal(resAfterExp.expiredQuantity, 20);

    const volAfterExp = await userModel.findById(volunteer1User._id);
    assert.equal(volAfterExp.activeAssignmentsCount, 0);

    // 5. Soft archival on DELETE when historical requests exist (record preserved for requests)
    const delRes = await apiCall(`/api/resources/${resId}`, { method: 'DELETE', token: donorToken });
    assert.equal(delRes.status, 200);
    const archivedDoc = await resourceModel.findById(resId);
    assert.ok(archivedDoc);
    assert.equal(archivedDoc.isArchived, true);
    assert.equal(archivedDoc.isActive, false);
});

test('11. Public Impact & Admin Analytics, Privacy Guards, Archived Match Exclusion & Expiry Recovery Sweep', async () => {
    const { processExpiredResources } = require('../utils/expiryScheduler');

    // 1. Public impact endpoint requires no auth and leaks no PII
    const pubImpact = await apiCall('/api/analytics/impact');
    assert.equal(pubImpact.status, 200);
    assert.equal(typeof pubImpact.data.summary.totalResources, 'number');
    assert.equal(typeof pubImpact.data.summary.totalUnitsDelivered, 'number');
    assert.ok(Array.isArray(pubImpact.data.categoryBreakdown));
    assert.ok(Array.isArray(pubImpact.data.monthlyImpact));
    assert.equal(pubImpact.data.monthlyImpact.length, 12);

    // 2. Admin analytics is protected (403 for non-admin, 200 for admin)
    const forbiddenAnalytics = await apiCall('/api/admin/analytics', { token: receiver1Token });
    assert.equal(forbiddenAnalytics.status, 403);

    const adminAnalytics = await apiCall('/api/admin/analytics?startDate=2020-01-01', { token: adminToken });
    assert.equal(adminAnalytics.status, 200);
    assert.ok(adminAnalytics.data.users.total >= 1);
    assert.ok(Array.isArray(adminAnalytics.data.volunteerActivity));
    assert.ok(Array.isArray(adminAnalytics.data.monthlyDonations));

    // 3. matchDonors excludes archived resources and strips donor.phone
    const future = new Date(Date.now() + 48 * 3600 * 1000).toISOString();
    const matchRes = await apiCall('/api/resources', {
        method: 'POST',
        token: donorToken,
        body: {
            title: 'Match Privacy Rice',
            description: '25 Kg rice',
            category: 'Food',
            quantity: 25,
            unit: 'Kg',
            district: 'Chennai',
            city: 'Chennai',
            area: 'Adyar',
            expiryDate: future
        }
    });
    assert.equal(matchRes.status, 201);
    const matchResId = matchRes.data.data._id;

    await apiCall(`/api/admin/resources/${matchResId}/verify`, {
        method: 'PATCH',
        token: adminToken,
        body: { verificationStatus: 'Verified' }
    });

    const getSingle = await apiCall(`/api/resources/${matchResId}`, { token: receiver1Token });
    assert.equal(getSingle.status, 200);
    assert.equal(getSingle.data.donorId.phone, undefined);

    const matched = await apiCall('/api/requests/match', {
        method: 'POST',
        token: receiver1Token,
        body: { category: 'Food', requestedQuantity: 5, city: 'Chennai' }
    });
    assert.equal(matched.status, 200);
    const hit = matched.data.matches.find((m) => String(m.resourceId) === String(matchResId));
    assert.ok(hit);
    assert.equal(hit.donor.phone, undefined);

    // Mark archived directly and ensure matchDonors excludes it
    await resourceModel.findByIdAndUpdate(matchResId, { isArchived: true });
    const matchedAfterArchive = await apiCall('/api/requests/match', {
        method: 'POST',
        token: receiver1Token,
        body: { category: 'Food', requestedQuantity: 5, city: 'Chennai' }
    });
    assert.equal(
        matchedAfterArchive.data.matches.some((m) => String(m.resourceId) === String(matchResId)),
        false
    );

    // 4. Recovery sweep cleans up orphaned Pending request on an already-Expired resource
    const donorUser = await userModel.findOne({ email: 'donor.test@surpluslink.org' });
    const orphanRes = await resourceModel.create({
        title: 'Orphan Recovery Batch',
        description: 'Already expired resource',
        category: 'Food',
        quantity: 10,
        availableQuantity: 10,
        totalQuantity: 10,
        reservedQuantity: 0,
        unit: 'Kg',
        district: 'Chennai',
        city: 'Chennai',
        area: 'Adyar',
        expiryDate: new Date(Date.now() - 5000),
        verificationStatus: 'Verified',
        status: 'Expired',
        donorId: donorUser._id
    });
    const orphanReq = await requestModel.create({
        resourceId: orphanRes._id,
        receiverId: receiver2User._id,
        donorId: donorUser._id,
        requestedQuantity: 4,
        status: 'Pending'
    });
    await processExpiredResources();
    const orphanAfter = await requestModel.findById(orphanReq._id);
    assert.equal(orphanAfter.status, 'Expired');
});

test('12. Review Regressions: Assignment Rollback Guard, Notification Outbox, Atomic Reset, Expiry Reconciliation & Route Tracking', async () => {
    const crypto = require('crypto');
    const notificationModel = require('../models/notificationSchema');
    const notificationOutboxModel = require('../models/notificationOutboxSchema');
    const { notifyUsers, processNotificationOutbox } = require('../utils/notifications');
    const { processExpiredResources, reconcileExpiredResourceInventory } = require('../utils/expiryScheduler');

    // 1. Post-commit notification failure does NOT roll back volunteer activeAssignmentsCount
    const donorUser = await userModel.findOne({ email: 'donor.test@surpluslink.org' });
    const future = new Date(Date.now() + 72 * 3600 * 1000).toISOString();
    const resAdd = await apiCall('/api/resources', {
        method: 'POST',
        token: donorToken,
        body: {
            title: 'Regression Route Batch',
            description: '15 Kg rice',
            category: 'Food',
            quantity: 15,
            unit: 'Kg',
            district: 'Chennai',
            city: 'Chennai',
            area: 'Adyar',
            location: { latitude: 13.0067, longitude: 80.2572 },
            expiryDate: future
        }
    });
    assert.equal(resAdd.status, 201);
    const resId = resAdd.data.data._id;
    await apiCall(`/api/admin/resources/${resId}/verify`, {
        method: 'PATCH',
        token: adminToken,
        body: { verificationStatus: 'Verified' }
    });

    await userModel.findByIdAndUpdate(receiver2User._id, {
        location: { latitude: 13.0827, longitude: 80.2707 }
    });
    const reqCreate = await apiCall('/api/requests', {
        method: 'POST',
        token: receiver2Token,
        body: { resourceId: resId, requestedQuantity: 5 }
    });
    assert.equal(reqCreate.status, 201);
    const reqId = reqCreate.data.data._id;
    await apiCall(`/api/requests/${reqId}/Accepted`, { method: 'PATCH', token: donorToken });

    await userModel.findByIdAndUpdate(volunteer1User._id, {
        isAvailable: true,
        activeAssignmentsCount: 0,
        maxActiveDeliveries: 3
    });

    const origInsertMany = notificationModel.insertMany.bind(notificationModel);
    notificationModel.insertMany = async () => {
        throw new Error('Simulated notification DB failure');
    };
    let assignRes;
    try {
        assignRes = await apiCall(`/api/admin/requests/${reqId}/assign/${volunteer1User._id}`, {
            method: 'PATCH',
            token: adminToken
        });
    } finally {
        notificationModel.insertMany = origInsertMany;
    }

    assert.equal(assignRes.status, 200);
    assert.equal(assignRes.data.notificationQueued, true);
    const volAfterAssign = await userModel.findById(volunteer1User._id);
    assert.equal(volAfterAssign.activeAssignmentsCount, 1);

    // 2. Notification outbox retries queued notification cleanly (including stale lease recovery)
    await notificationOutboxModel.updateMany({ status: 'pending' }, { $set: { nextRetryAt: new Date(Date.now() - 1000) } });
    const outboxResult = await processNotificationOutbox();
    assert.ok(outboxResult.sent >= 1);

    const staleEntry = await notificationOutboxModel.create({
        recipientIds: [donorUser._id],
        type: 'ADMIN_ALERT',
        title: 'Stale Lease Recovery Test',
        message: 'Recovered after simulated crash',
        status: 'processing',
        lockedAt: new Date(Date.now() - 5 * 60 * 1000),
        lockedBy: 'crashed-worker'
    });
    const staleResult = await processNotificationOutbox();
    assert.ok(staleResult.sent >= 1);
    const recoveredDoc = await notificationOutboxModel.findById(staleEntry._id);
    assert.equal(recoveredDoc.status, 'sent');
    assert.equal(recoveredDoc.lockedAt, null);

    const directFail = await notifyUsers({
        recipientIds: [donorUser._id],
        type: 'ADMIN_ALERT',
        title: 'Outbox Direct Test',
        message: 'Testing non-throwing wrapper'
    });
    assert.equal(directFail.delivered, true);

    // 3. Atomic single-use password reset token under concurrent attempts
    const rawTok = 'concurrent-reset-token-regression-123';
    const hashTok = crypto.createHash('sha256').update(rawTok).digest('hex');
    await userModel.findByIdAndUpdate(receiver2User._id, {
        resetPasswordTokenHash: hashTok,
        resetPasswordExpiresAt: new Date(Date.now() + 10 * 60 * 1000)
    });
    const [resetA, resetB] = await Promise.all([
        apiCall('/api/users/reset-password', { method: 'POST', body: { token: rawTok, newPassword: 'ConcurrentPassword@1' } }),
        apiCall('/api/users/reset-password', { method: 'POST', body: { token: rawTok, newPassword: 'ConcurrentPassword@2' } })
    ]);
    assert.equal([resetA, resetB].filter((r) => r.status === 200).length, 1);
    assert.equal([resetA, resetB].filter((r) => r.status === 400).length, 1);

    // 4. GPS tracking exposes pickup, dropoff, straightLineDistanceKm (and optional roadRoute) only to participants
    const volCoordRes = await apiCall(`/api/volunteer/requests/${reqId}/location`, {
        method: 'PATCH',
        token: volunteer1Token,
        body: { latitude: 13.0418, longitude: 80.2341 }
    });
    assert.equal(volCoordRes.status, 200);

    const forbiddenTrack = await apiCall(`/api/requests/${reqId}/tracking`, { token: receiver1Token });
    assert.equal(forbiddenTrack.status, 403);

    const okTrack = await apiCall(`/api/requests/${reqId}/tracking`, { token: receiver2Token });
    assert.equal(okTrack.status, 200);
    assert.ok(okTrack.data.pickupLocation);
    assert.ok(okTrack.data.dropoffLocation);
    assert.equal(typeof okTrack.data.straightLineDistanceKm, 'number');
    assert.ok(okTrack.data.roadRoute === null || okTrack.data.roadRoute.source === 'osrm');

    // 5. Expiry reconciliation repairs mismatched available/reserved/expired counts without touching Picked Up
    await resourceModel.findByIdAndUpdate(resId, {
        status: 'Expired',
        availableQuantity: 7,
        quantity: 7,
        reservedQuantity: 99,
        expiredQuantity: 0
    });
    await processExpiredResources();
    const reconciled = await reconcileExpiredResourceInventory(resId);
    assert.equal(reconciled.availableQuantity, 0);
    assert.equal(reconciled.quantity, 0);
    assert.equal(reconciled.reservedQuantity, 0);
    assert.equal(reconciled.expiredQuantity, 15);
});
