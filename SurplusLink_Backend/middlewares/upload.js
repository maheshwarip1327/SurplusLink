const path = require('path');
const fs = require('fs');
const crypto = require('crypto');
const multer = require('multer');

const UPLOAD_DIR = process.env.UPLOAD_DIR
    ? path.resolve(process.env.UPLOAD_DIR)
    : path.join(__dirname, '..', 'uploads', 'images');

fs.mkdirSync(UPLOAD_DIR, { recursive: true });

const ALLOWED_MIME_TO_EXT = {
    'image/jpeg': '.jpg',
    'image/png': '.png',
    'image/webp': '.webp'
};

const storage = multer.diskStorage({
    destination: (req, file, cb) => {
        cb(null, UPLOAD_DIR);
    },
    filename: (req, file, cb) => {
        const ext = ALLOWED_MIME_TO_EXT[file.mimetype];
        if (!ext) {
            return cb(new Error('Unsupported Image Type'));
        }
        const unique = crypto.randomBytes(16).toString('hex');
        return cb(null, `${Date.now()}-${unique}${ext}`);
    }
});

const fileFilter = (req, file, cb) => {
    const ext = path.extname(file.originalname || '').toLowerCase();
    const allowedExts = ['.jpg', '.jpeg', '.png', '.webp'];
    if (!ALLOWED_MIME_TO_EXT[file.mimetype] || !allowedExts.includes(ext)) {
        return cb(new Error('Only JPG, PNG, and WEBP Images Are Allowed'));
    }
    return cb(null, true);
};

const uploadImage = multer({
    storage,
    fileFilter,
    limits: {
        fileSize: 2 * 1024 * 1024 // 2 MB max
    }
});

function hasValidImageMagicBytes(filePath, mimetype) {
    try {
        const fd = fs.openSync(filePath, 'r');
        const header = Buffer.alloc(12);
        const bytesRead = fs.readSync(fd, header, 0, 12, 0);
        fs.closeSync(fd);
        if (bytesRead < 4) return false;

        if (mimetype === 'image/jpeg') {
            return header[0] === 0xff && header[1] === 0xd8 && header[2] === 0xff;
        }
        if (mimetype === 'image/png') {
            return (
                header[0] === 0x89 &&
                header[1] === 0x50 &&
                header[2] === 0x4e &&
                header[3] === 0x47 &&
                header[4] === 0x0d &&
                header[5] === 0x0a &&
                header[6] === 0x1a &&
                header[7] === 0x0a
            );
        }
        if (mimetype === 'image/webp') {
            return (
                bytesRead >= 12 &&
                header.slice(0, 4).toString('ascii') === 'RIFF' &&
                header.slice(8, 12).toString('ascii') === 'WEBP'
            );
        }
        return false;
    } catch {
        return false;
    }
}

function isCloudinaryConfigured() {
    return Boolean(
        process.env.CLOUDINARY_CLOUD_NAME &&
        process.env.CLOUDINARY_API_KEY &&
        process.env.CLOUDINARY_API_SECRET
    );
}

async function persistUploadedImage(file) {
    if (!file) return null;

    if (!hasValidImageMagicBytes(file.path, file.mimetype)) {
        try {
            if (fs.existsSync(file.path)) fs.unlinkSync(file.path);
        } catch {
            // ignore cleanup failure
        }
        const err = new Error('Invalid Image File Signature');
        err.statusCode = 400;
        throw err;
    }

    if (!isCloudinaryConfigured()) {
        return `/uploads/images/${file.filename}`;
    }

    const cloudName = process.env.CLOUDINARY_CLOUD_NAME;
    const apiKey = process.env.CLOUDINARY_API_KEY;
    const apiSecret = process.env.CLOUDINARY_API_SECRET;
    const timestamp = Math.floor(Date.now() / 1000);
    const folder = 'surpluslink';

    const signaturePayload = `folder=${folder}&timestamp=${timestamp}${apiSecret}`;
    const signature = crypto.createHash('sha1').update(signaturePayload).digest('hex');

    const buffer = fs.readFileSync(file.path);
    const formData = new FormData();
    formData.append('file', new Blob([buffer], { type: file.mimetype }), file.filename);
    formData.append('api_key', apiKey);
    formData.append('timestamp', String(timestamp));
    formData.append('folder', folder);
    formData.append('signature', signature);

    const res = await fetch(`https://api.cloudinary.com/v1_1/${cloudName}/image/upload`, {
        method: 'POST',
        body: formData
    });

    try {
        if (fs.existsSync(file.path)) fs.unlinkSync(file.path);
    } catch {
        // non-fatal cleanup
    }

    if (!res.ok) {
        throw new Error('Cloud Image Upload Failed');
    }

    const data = await res.json();
    return data.secure_url || data.url;
}

function deleteLocalImageIfOwned(imagePath) {
    if (!imagePath || typeof imagePath !== 'string') return;
    if (!imagePath.startsWith('/uploads/images/')) return;

    const filename = path.basename(imagePath);
    const fullPath = path.join(UPLOAD_DIR, filename);
    if (fullPath.startsWith(UPLOAD_DIR) && fs.existsSync(fullPath)) {
        try {
            fs.unlinkSync(fullPath);
        } catch {
            // non-fatal cleanup
        }
    }
}

module.exports = {
    UPLOAD_DIR,
    uploadImage,
    hasValidImageMagicBytes,
    isCloudinaryConfigured,
    persistUploadedImage,
    deleteLocalImageIfOwned
};
