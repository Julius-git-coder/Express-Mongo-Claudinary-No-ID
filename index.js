import express from "express";
import mongoose from "mongoose";
import dotenv from "dotenv";
import multer from "multer";
import path from "path";
import { v2 as cloudinary } from "cloudinary";

const app = express();
dotenv.config();

// Configure Cloudinary
cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
  secure: true,
});

const PORT = process.env.PORT || 7000;
const MONGODBURL = process.env.MONGODB_URI;

// CORS middleware
app.use((req, res, next) => {
  res.header("Access-Control-Allow-Origin", "*");
  res.header("Access-Control-Allow-Methods", "GET, POST, DELETE, PUT, OPTIONS");
  res.header("Access-Control-Allow-Headers", "Content-Type, Authorization");

  if (req.method === "OPTIONS") {
    return res.sendStatus(200);
  }
  next();
});

// Middleware to parse JSON
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Configure multer for file uploads (store in memory)
const storage = multer.memoryStorage();
const upload = multer({
  storage: storage,
  limits: {
    fileSize: 5 * 1024 * 1024, // 5MB limit
  },
  fileFilter: (req, file, cb) => {
    const allowedTypes = /jpeg|jpg|png|gif|pdf|doc|docx|txt/;
    const extname = allowedTypes.test(
      path.extname(file.originalname).toLowerCase()
    );
    const mimetype = allowedTypes.test(file.mimetype);

    if (mimetype && extname) {
      return cb(null, true);
    } else {
      cb(new Error("Only images, PDFs, and documents are allowed!"));
    }
  },
});

mongoose
  .connect(MONGODBURL)
  .then(() => {
    console.log("Database connected successfully");
    app.listen(PORT, () => {
      console.log(`Server is running on port ${PORT}`);
    });
  })
  .catch((error) => console.log(error));

// Updated user schema - store Cloudinary URL
const userSchema = new mongoose.Schema({
  name: String,
  age: Number,
  file: {
    url: String,
    publicId: String, // Store Cloudinary public_id for deletion
    filename: String,
    uploadDate: {
      type: Date,
      default: Date.now,
    },
  },
});

const UserModel = mongoose.model("users", userSchema);

app.get("/", (req, res) => {
  res.send("Server is working!");
});

// Get all users
app.get("/getUsers", async (req, res) => {
  try {
    const userData = await UserModel.find();
    res.json(userData);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Create user with file upload to Cloudinary
app.post("/addUser", upload.single("file"), async (req, res) => {
  try {
    const { name, age } = req.body;

    const newUser = {
      name,
      age: parseInt(age),
    };

    // If file is uploaded, upload to Cloudinary
    if (req.file) {
      try {
        // Upload to Cloudinary using upload_stream
        const uploadResult = await new Promise((resolve, reject) => {
          const uploadStream = cloudinary.uploader.upload_stream(
            {
              folder: "users",
              resource_type: "auto",
              use_filename: true,
              unique_filename: true,
            },
            (error, result) => {
              if (error) {
                console.error("Cloudinary upload error:", error);
                reject(error);
              } else {
                resolve(result);
              }
            }
          );

          // Write the buffer to the stream
          uploadStream.end(req.file.buffer);
        });

        newUser.file = {
          url: uploadResult.secure_url,
          publicId: uploadResult.public_id,
          filename: req.file.originalname,
        };

        console.log(
          "File uploaded successfully to Cloudinary:",
          uploadResult.secure_url
        );
      } catch (uploadError) {
        console.error("Error uploading to Cloudinary:", uploadError);
        return res.status(400).json({
          error: "Failed to upload file to Cloudinary",
          details: uploadError.message,
        });
      }
    }

    const user = await UserModel.create(newUser);
    res.status(201).json({
      message: "User created successfully",
      userId: user._id,
      name: user.name,
      age: user.age,
      hasFile: !!user.file,
      fileUrl: user.file?.url,
    });
  } catch (error) {
    console.error("Error creating user:", error);
    res.status(400).json({ error: error.message });
  }
});

// Get specific user with file
app.get("/getUser/:id", async (req, res) => {
  try {
    const user = await UserModel.findById(req.params.id);
    if (!user) {
      return res.status(404).json({ error: "User not found" });
    }
    res.json(user);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Download/view user's file by redirecting to Cloudinary URL
app.get("/downloadFile/:id", async (req, res) => {
  try {
    const user = await UserModel.findById(req.params.id);

    if (!user) {
      return res.status(404).json({ error: "User not found" });
    }

    if (!user.file || !user.file.url) {
      return res.status(404).json({ error: "No file found for this user" });
    }

    // Redirect directly to Cloudinary URL
    res.redirect(user.file.url);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Delete user and associated Cloudinary file
app.delete("/deleteUser/:id", async (req, res) => {
  try {
    const user = await UserModel.findById(req.params.id);

    if (!user) {
      return res.status(404).json({ error: "User not found" });
    }

    // Delete file from Cloudinary if exists
    if (user.file && user.file.publicId) {
      try {
        await cloudinary.uploader.destroy(user.file.publicId);
        console.log("File deleted from Cloudinary:", user.file.publicId);
      } catch (cloudinaryError) {
        console.error("Error deleting from Cloudinary:", cloudinaryError);
        // Continue with user deletion even if Cloudinary deletion fails
      }
    }

    await UserModel.findByIdAndDelete(req.params.id);
    res.json({ message: "User and associated file deleted successfully" });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});
