import { Banner } from '../models/BannerSchema.js';
import fs from 'fs/promises';
import path from 'path';

// Get all banners
export const getAllBanners = async (req, res) => {
  try {
    const banners = await Banner.find().sort({ displayOrder: 1, createdAt: -1 });
    res.json(banners);
  } catch (error) {
    console.error('Error in getAllBanners:', error);
    res.status(500).json({ message: error.message });
  }
};

// Get active banners
export const getActiveBanners = async (req, res) => {
  try {
    const currentDate = new Date();
    const banners = await Banner.find({
      isActive: true,
      startDate: { $lte: currentDate },
      endDate: { $gte: currentDate }
    }).sort({ displayOrder: 1 });
    res.json(banners);
  } catch (error) {
    console.error('Error in getActiveBanners:', error);
    res.status(500).json({ message: error.message });
  }
};

// Add a new banner
export const addBanner = async (req, res) => {
  try {
    console.log('Received banner data:', req.body);
    console.log('Received file:', req.file);

    if (!req.file) {
      return res.status(400).json({ message: 'No image file provided' });
    }

    const { title, description, startDate, endDate, displayOrder, isActive } = req.body;

    if (!title) {
      return res.status(400).json({ message: 'Title is required' });
    }

    if (!startDate || !endDate) {
      return res.status(400).json({ message: 'Start date and end date are required' });
    }

    const banner = new Banner({
      image: req.file.filename,
      title,
      description: description || '',
      startDate: new Date(startDate),
      endDate: new Date(endDate),
      displayOrder: parseInt(displayOrder) || 0,
      isActive: isActive === 'true'
    });

    console.log('Creating banner with data:', banner);

    const newBanner = await banner.save();
    console.log('Banner saved successfully:', newBanner);
    res.status(201).json(newBanner);
  } catch (error) {
    console.error('Error in addBanner:', error);
    if (req.file) {
      // Clean up uploaded file if there's an error
      try {
        await fs.unlink(path.join('uploads', req.file.filename));
      } catch (unlinkError) {
        console.error('Error deleting uploaded file:', unlinkError);
      }
    }
    res.status(400).json({ message: error.message });
  }
};

// Update a banner
export const updateBanner = async (req, res) => {
  try {
    console.log('Updating banner. Body:', req.body);
    console.log('File:', req.file);

    const { id } = req.params;
    const { title, description, startDate, endDate, displayOrder, isActive } = req.body;

    const banner = await Banner.findById(id);
    if (!banner) {
      return res.status(404).json({ message: 'Banner not found' });
    }

    // Update image if new file is uploaded
    if (req.file) {
      // Delete old image
      try {
        await fs.unlink(path.join('uploads', banner.image));
      } catch (error) {
        console.error('Error deleting old image:', error);
      }
      banner.image = req.file.filename;
    }

    // Update other fields
    if (title) banner.title = title;
    if (description !== undefined) banner.description = description;
    if (startDate) banner.startDate = new Date(startDate);
    if (endDate) banner.endDate = new Date(endDate);
    if (displayOrder !== undefined) banner.displayOrder = parseInt(displayOrder) || 0;
    if (isActive !== undefined) banner.isActive = isActive === 'true';

    console.log('Updating banner with data:', banner);

    const updatedBanner = await banner.save();
    console.log('Banner updated successfully:', updatedBanner);
    res.json(updatedBanner);
  } catch (error) {
    console.error('Error in updateBanner:', error);
    if (req.file) {
      // Clean up uploaded file if there's an error
      try {
        await fs.unlink(path.join('uploads', req.file.filename));
      } catch (unlinkError) {
        console.error('Error deleting uploaded file:', unlinkError);
      }
    }
    res.status(400).json({ message: error.message });
  }
};

// Delete a banner
export const deleteBanner = async (req, res) => {
  try {
    const banner = await Banner.findById(req.params.id);
    if (!banner) {
      return res.status(404).json({ message: 'Banner not found' });
    }

    // Delete image file
    try {
      await fs.unlink(path.join('uploads', banner.image));
    } catch (error) {
      console.error('Error deleting image file:', error);
    }

    await banner.deleteOne();
    res.json({ message: 'Banner deleted successfully' });
  } catch (error) {
    console.error('Error in deleteBanner:', error);
    res.status(500).json({ message: error.message });
  }
}; 