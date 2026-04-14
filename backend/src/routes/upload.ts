import express from 'express';
import multer from 'multer';
import path from 'path';
import fs from 'fs/promises';
import { analyzeImage, analyzeImageWithOpenRouter } from '../services/visionService';
import { SessionManager } from '../config/redis';

const router = express.Router();

// Configure multer for file uploads
const storage = multer.diskStorage({
  destination: async (req, file, cb) => {
    const uploadDir = path.join(process.cwd(), 'uploads');
    try {
      await fs.mkdir(uploadDir, { recursive: true });
      cb(null, uploadDir);
    } catch (error) {
      cb(error as Error, '');
    }
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, file.fieldname + '-' + uniqueSuffix + path.extname(file.originalname));
  },
});

const upload = multer({
  storage,
  limits: {
    fileSize: 10 * 1024 * 1024, // 10MB limit
  },
  fileFilter: (req, file, cb) => {
    if (file.mimetype.startsWith('image/')) {
      cb(null, true);
    } else {
      cb(new Error('Only image files are allowed'));
    }
  },
});

// Upload endpoint
router.post('/', upload.array('images', 5), async (req, res) => {
  try {
    const { sessionId } = req.body;
    const files = req.files as Express.Multer.File[];
    
    if (!files || files.length === 0) {
      return res.status(400).json({ error: 'No files uploaded' });
    }
    
    if (!sessionId) {
      return res.status(400).json({ error: 'Session ID required' });
    }
    
    // Get current session
    const session = await SessionManager.getSession(sessionId);
    if (!session) {
      return res.status(404).json({ error: 'Session not found' });
    }
    
    // Analyze uploaded images using OpenRouter
    const imageAnalyses = await Promise.all(
      files.map(async (file) => {
        const imageUrl = `/uploads/${file.filename}`;
        // Try to use OpenRouter first, fallback to mock if needed
        const analysis = await analyzeImageWithOpenRouter(imageUrl);
        return {
          filename: file.filename,
          path: imageUrl,
          originalName: file.originalname,
          size: file.size,
          analysis,
        };
      })
    );
    
    // Update session with product images
    const updatedSession = {
      ...session,
      hasProduct: true,
      productData: {
        ...session.productData,
        images: imageAnalyses.map(img => img.path),
        imageAnalyses,
      },
    };
    
    await SessionManager.setSession(sessionId, updatedSession);
    
    res.json({
      message: 'Files uploaded successfully',
      files: imageAnalyses,
      sessionState: updatedSession,
    });
  } catch (error) {
    console.error('Upload error:', error);
    res.status(500).json({ error: 'Upload failed' });
  }
});

// Serve uploaded files
router.get('/:filename', async (req, res) => {
  try {
    const filename = req.params.filename;
    const filePath = path.join(process.cwd(), 'uploads', filename);
    
    // Check if file exists
    await fs.access(filePath);
    
    res.sendFile(filePath);
  } catch (error) {
    res.status(404).json({ error: 'File not found' });
  }
});

export default router;
