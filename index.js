// import express from "express";
// import mongoose from "mongoose";
// import dotenv from "dotenv";
// import multer from "multer";
// import path from "path";

// const app = express();
// dotenv.config();

// const PORT = process.env.PORT || 7000;
// const MONGODBURL = process.env.MONGODB_URI;

// // CORS middleware - MUST be before other middleware
// app.use((req, res, next) => {
//   res.header("Access-Control-Allow-Origin", "*");
//   res.header("Access-Control-Allow-Methods", "GET, POST, DELETE, PUT, OPTIONS");
//   res.header("Access-Control-Allow-Headers", "Content-Type, Authorization");

//   // Handle preflight requests
//   if (req.method === "OPTIONS") {
//     return res.sendStatus(200);
//   }
//   next();
// });

// // Middleware to parse JSON
// app.use(express.json());
// app.use(express.urlencoded({ extended: true }));

// // Configure multer for file uploads (store in memory)
// const storage = multer.memoryStorage();
// const upload = multer({
//   storage: storage,
//   limits: {
//     fileSize: 5 * 1024 * 1024, // 5MB limit
//   },
//   fileFilter: (req, file, cb) => {
//     // Accept images, PDFs, and documents
//     const allowedTypes = /jpeg|jpg|png|gif|pdf|doc|docx|txt/;
//     const extname = allowedTypes.test(
//       path.extname(file.originalname).toLowerCase()
//     );
//     const mimetype = allowedTypes.test(file.mimetype);

//     if (mimetype && extname) {
//       return cb(null, true);
//     } else {
//       cb(new Error("Only images, PDFs, and documents are allowed!"));
//     }
//   },
// });

// mongoose
//   .connect(MONGODBURL)
//   .then(() => {
//     console.log("database is connected successfully ");
//     app.listen(PORT, () => {
//       console.log(`server is running on port ${PORT}`);
//     });
//   })
//   .catch((error) => console.log(error));

// // Updated user schema with file upload support
// const userSchema = new mongoose.Schema({
//   name: String,
//   age: Number,
//   file: {
//     data: Buffer,
//     contentType: String,
//     filename: String,
//     uploadDate: {
//       type: Date,
//       default: Date.now,
//     },
//   },
// });

// const UserModel = mongoose.model("users", userSchema);

// app.get("/", (req, res) => {
//   res.send(" Server is working!");
// });

// // Get all users
// app.get("/getUsers", async (req, res) => {
//   try {
//     const userData = await UserModel.find().select("-file.data");
//     res.json(userData);
//   } catch (error) {
//     res.status(500).json({ error: error.message });
//   }
// });

// // Create user with file upload
// app.post("/addUser", upload.single("file"), async (req, res) => {
//   try {
//     const { name, age } = req.body;

//     const newUser = {
//       name,
//       age: parseInt(age),
//     };

//     // If file is uploaded, add it to the user object
//     if (req.file) {
//       newUser.file = {
//         data: req.file.buffer,
//         contentType: req.file.mimetype,
//         filename: req.file.originalname,
//       };
//     }

//     const user = await UserModel.create(newUser);
//     res.status(201).json({
//       message: "User created successfully",
//       userId: user._id,
//       name: user.name,
//       age: user.age,
//       hasFile: !!user.file,
//     });
//   } catch (error) {
//     res.status(400).json({ error: error.message });
//   }
// });

// // Get specific user with file
// app.get("/getUser/:id", async (req, res) => {
//   try {
//     const user = await UserModel.findById(req.params.id);
//     if (!user) {
//       return res.status(404).json({ error: "User not found" });
//     }
//     res.json(user);
//   } catch (error) {
//     res.status(500).json({ error: error.message });
//   }
// });

// // Download user's file
// app.get("/downloadFile/:id", async (req, res) => {
//   try {
//     const user = await UserModel.findById(req.params.id);

//     if (!user) {
//       return res.status(404).json({ error: "User not found" });
//     }

//     if (!user.file || !user.file.data) {
//       return res.status(404).json({ error: "No file found for this user" });
//     }

//     res.set({
//       "Content-Type": user.file.contentType,
//       "Content-Disposition": `attachment; filename="${user.file.filename}"`,
//     });

//     res.send(user.file.data);
//   } catch (error) {
//     res.status(500).json({ error: error.message });
//   }
// });

// // Delete user
// app.delete("/deleteUser/:id", async (req, res) => {
//   try {
//     const user = await UserModel.findByIdAndDelete(req.params.id);
//     if (!user) {
//       return res.status(404).json({ error: "User not found" });
//     }
//     res.json({ message: "User deleted successfully" });
//   } catch (error) {
//     res.status(500).json({ error: error.message });
//   }
// });




import express from "express";
import mongoose from "mongoose";
import dotenv from "dotenv";
import multer from "multer";
import path from "path";
import { v2 as cloudinary } from "cloudinary"; // Add this import

const app = express();
dotenv.config();

// Configure Cloudinary - add these lines
cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
});

const PORT = process.env.PORT || 7000;
const MONGODBURL = process.env.MONGODB_URI;

// CORS middleware - MUST be before other middleware
app.use((req, res, next) => {
  res.header("Access-Control-Allow-Origin", "*");
  res.header("Access-Control-Allow-Methods", "GET, POST, DELETE, PUT, OPTIONS");
  res.header("Access-Control-Allow-Headers", "Content-Type, Authorization");

  // Handle preflight requests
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
    // Accept images, PDFs, and documents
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
    console.log("database is connected successfully ");
    app.listen(PORT, () => {
      console.log(`server is running on port ${PORT}`);
    });
  })
  .catch((error) => console.log(error));

// Updated user schema - store Cloudinary URL instead of binary data
const userSchema = new mongoose.Schema({
  name: String,
  age: Number,
  file: {
    url: String, // Cloudinary secure URL
    filename: String,
    uploadDate: {
      type: Date,
      default: Date.now,
    },
  },
});

const UserModel = mongoose.model("users", userSchema);

app.get("/", (req, res) => {
  res.send(" Server is working!");
});

// Get all users
app.get("/getUsers", async (req, res) => {
  try {
    const userData = await UserModel.find(); // No need to select -file.data anymore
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

    // If file is uploaded, upload to Cloudinary and store URL
    if (req.file) {
      const uploadResult = await new Promise((resolve, reject) => {
        const uploadStream = cloudinary.uploader.upload_stream(
          {
            resource_type: "auto", // Auto-detect image/video/raw
            folder: "users", // Optional: organize in a folder
          },
          (error, result) => {
            if (error) {
              reject(error);
            } else {
              resolve(result);
            }
          }
        );
        uploadStream.end(req.file.buffer);
      });

      newUser.file = {
        url: uploadResult.secure_url,
        filename: req.file.originalname,
      };
    }

    const user = await UserModel.create(newUser);
    res.status(201).json({
      message: "User created successfully",
      userId: user._id,
      name: user.name,
      age: user.age,
      hasFile: !!user.file,
    });
  } catch (error) {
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

// Updated: Download user's file by redirecting to Cloudinary URL (forces download via transformation)
app.get("/downloadFile/:id", async (req, res) => {
  try {
    const user = await UserModel.findById(req.params.id);

    if (!user) {
      return res.status(404).json({ error: "User not found" });
    }

    if (!user.file || !user.file.url) {
      return res.status(404).json({ error: "No file found for this user" });
    }

    // Redirect to Cloudinary URL with attachment flag to encourage download
    const downloadUrl = `${user.file.url}/fl_attachment/${user.file.filename}`;
    res.redirect(downloadUrl);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Delete user (Cloudinary files are not auto-deleted; handle manually if needed via cloudinary.uploader.destroy(public_id))
app.delete("/deleteUser/:id", async (req, res) => {
  try {
    const user = await UserModel.findById(req.params.id);
    if (user && user.file && user.file.url) {
      // Optional: Extract public_id from URL and delete from Cloudinary
      // const publicId = user.file.url.split('/').slice(-2, -1)[0]; // Adjust based on URL structure
      // await cloudinary.uploader.destroy(publicId);
    }

    const deletedUser = await UserModel.findByIdAndDelete(req.params.id);
    if (!deletedUser) {
      return res.status(404).json({ error: "User not found" });
    }
    res.json({ message: "User deleted successfully" });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});