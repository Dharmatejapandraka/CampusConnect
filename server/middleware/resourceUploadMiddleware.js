
const multer = require("multer");
const path = require("path");
const fs = require("fs");
const crypto = require("crypto");

const uploadDirectory = path.resolve(
    __dirname,
    "..",
    "private_uploads",
    "resources"
);

const storage = multer.diskStorage({
    destination: (req, file, cb) => {
        // Ensure the directory exists before Multer opens the file.
        fs.mkdir(uploadDirectory, { recursive: true }, (error) => {
            if (error) {
                console.error("Resource directory creation error:", error);
                return cb(error);
            }

            console.log("PDF upload directory:", uploadDirectory);
            cb(null, uploadDirectory);
        });
    },

    filename: (req, file, cb) => {
        const uniqueName = `${crypto.randomUUID()}-${Date.now()}.pdf`;
        cb(null, uniqueName);
    }
});

const fileFilter = (req, file, cb) => {
    const extension = path.extname(file.originalname).toLowerCase();

    if (
        extension === ".pdf" &&
        file.mimetype === "application/pdf"
    ) {
        return cb(null, true);
    }

    cb(new Error("Only PDF files are allowed."));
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
