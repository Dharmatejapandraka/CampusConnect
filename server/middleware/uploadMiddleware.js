
const multer = require("multer");

const storage = multer.memoryStorage();

const fileFilter = (req, file, callback) => {
    const allowedMime = file.mimetype === "application/pdf";
    const allowedExtension = /\.pdf$/i.test(file.originalname);

    if (!allowedMime || !allowedExtension) {
        return callback(
            new Error("Only PDF files are allowed")
        );
    }

    callback(null, true);
};

const upload = multer({
    storage,
    fileFilter,
    limits: {
        fileSize: 10 * 1024 * 1024,
        files: 1
    }
});

module.exports = upload;
