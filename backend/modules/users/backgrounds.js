'use strict';

// Egridna: page backgrounds a user uploads from their own computer, beside
// the Unsplash photos. Up to MAX_BACKGROUNDS per user, 5MB each. They live
// in uploads/backgrounds, named bg-<userId>-<time>-<random>.<ext>, so the
// owner can be read off the name: no table is needed, and only the owner
// can open them (see middleware/uploadsAccess.js).

const fs = require('fs');
const path = require('path');
const multer = require('multer');
const { getConfig } = require('../../config/config');
const {
    imageFileFilter,
    randomUploadName,
} = require('../../utils/image-upload');

const MAX_BACKGROUNDS = 5;
const MAX_BYTES = 5 * 1024 * 1024;

const backgroundsDir = () => path.join(getConfig().uploadPath, 'backgrounds');

const ownerPrefix = (userId) => `bg-${userId}-`;

const isOwnBackground = (userId, filename) =>
    typeof filename === 'string' &&
    filename === path.basename(filename) &&
    filename.startsWith(ownerPrefix(userId));

const listBackgrounds = async (userId) => {
    let names = [];
    try {
        names = await fs.promises.readdir(backgroundsDir());
    } catch (error) {
        if (error.code === 'ENOENT') return [];
        throw error;
    }
    return names
        .filter((name) => isOwnBackground(userId, name))
        .sort()
        .map((name) => ({
            id: `upload:${name}`,
            filename: name,
            url: `/uploads/backgrounds/${name}`,
        }));
};

const upload = multer({
    storage: multer.diskStorage({
        destination: (req, file, cb) => {
            const dir = backgroundsDir();
            fs.mkdirSync(dir, { recursive: true });
            cb(null, dir);
        },
        filename: (req, file, cb) => {
            const userId = req.currentUser?.id || req.session?.userId;
            cb(null, randomUploadName(`bg-${userId}`, file.mimetype));
        },
    }),
    limits: { fileSize: MAX_BYTES },
    fileFilter: imageFileFilter(
        'Only image files (JPEG, PNG, GIF, WebP) are allowed!'
    ),
});

const removeFile = async (filePath) => {
    try {
        await fs.promises.unlink(filePath);
    } catch (error) {
        if (error.code !== 'ENOENT') throw error;
    }
};

const userIdOf = (req) => req.currentUser?.id || req.session?.userId;

const list = async (req, res, next) => {
    try {
        res.json({
            backgrounds: await listBackgrounds(userIdOf(req)),
            max: MAX_BACKGROUNDS,
        });
    } catch (error) {
        next(error);
    }
};

// Multer stores the file before this runs, so a sixth upload is removed
// again rather than kept.
const create = (req, res, next) => {
    upload.single('background')(req, res, async (uploadError) => {
        try {
            if (uploadError) {
                const tooBig = uploadError.code === 'LIMIT_FILE_SIZE';
                return res.status(400).json({
                    error: tooBig
                        ? 'The picture is larger than 5MB.'
                        : uploadError.message,
                });
            }
            if (!req.file) {
                return res.status(400).json({ error: 'No file uploaded' });
            }
            const userId = userIdOf(req);
            const all = await listBackgrounds(userId);
            if (all.length > MAX_BACKGROUNDS) {
                await removeFile(req.file.path);
                return res.status(400).json({
                    error: `You can keep up to ${MAX_BACKGROUNDS} pictures. Delete one first.`,
                });
            }
            const created = all.find((bg) => bg.filename === req.file.filename);
            return res.status(201).json({ background: created });
        } catch (error) {
            if (req.file?.path) await removeFile(req.file.path);
            return next(error);
        }
    });
};

const remove = async (req, res, next) => {
    try {
        const userId = userIdOf(req);
        const { filename } = req.params;
        if (!isOwnBackground(userId, filename)) {
            return res.status(404).json({ error: 'Not found' });
        }
        await removeFile(path.join(backgroundsDir(), filename));
        return res.status(204).end();
    } catch (error) {
        return next(error);
    }
};

// Called when an account is deleted.
const removeAllFor = async (userId) => {
    for (const bg of await listBackgrounds(userId)) {
        await removeFile(path.join(backgroundsDir(), bg.filename));
    }
};

module.exports = {
    MAX_BACKGROUNDS,
    isOwnBackground,
    listBackgrounds,
    list,
    create,
    remove,
    removeAllFor,
};
