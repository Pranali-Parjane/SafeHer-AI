import { Response } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { AuthRequest } from '../middleware/authMiddleware';
import { UserModel, IUserDoc } from '../models/db';
import { getJwtSecret } from '../config';

function sanitizeUser(user: Pick<IUserDoc, '_id' | 'name' | 'email' | 'phone' | 'role' | 'profilePhoto' | 'createdAt' | 'updatedAt'>) {
  return {
    _id: String(user._id),
    name: user.name,
    email: user.email,
    phone: user.phone,
    role: user.role,
    profilePhoto: user.profilePhoto,
    createdAt: user.createdAt,
    updatedAt: user.updatedAt
  };
}

export async function register(req: AuthRequest, res: Response) {
  try {
    const { name, email, phone, password } = req.body;
    if (!name || !email || !password) {
      return res.status(400).json({ message: 'Name, email and password are required' });
    }

    const normalizedEmail = String(email).trim().toLowerCase();
    const existingUser = await UserModel.findOne({ email: normalizedEmail }).lean();
    if (existingUser) {
      return res.status(400).json({ message: 'User with this email already exists' });
    }

    const passwordHash = await bcrypt.hash(password, 10);

    const newUser = await UserModel.create({
      name: String(name).trim(),
      email: normalizedEmail,
      phone: phone ? String(phone).trim() : '',
      role: 'passenger',
      passwordHash
    });

    const userId = String(newUser._id);
    const token = jwt.sign(
      { userId, email: newUser.email, role: newUser.role },
      getJwtSecret(),
      { expiresIn: '7d' }
    );

    res.status(201).json({
      message: 'Account registered successfully',
      token,
      user: sanitizeUser(newUser)
    });
  } catch (error: any) {
    res.status(500).json({ message: error.message });
  }
}

export async function login(req: AuthRequest, res: Response) {
  try {
    const { email, identifier, password } = req.body;
    const rawLoginId = (email ?? identifier ?? '').toString().trim();
    if (!rawLoginId || !password) {
      return res.status(400).json({ message: 'Email or phone and password are required' });
    }

    const normalizedId = rawLoginId.toLowerCase();
    const compactPhone = rawLoginId.replace(/\s+/g, '');

    const user = await UserModel.findOne({
      $or: [
        { email: normalizedId },
        ...(compactPhone ? [{ phone: rawLoginId }, { phone: compactPhone }] : [])
      ]
    }).select('+passwordHash');

    if (!user) {
      return res.status(401).json({ message: 'Invalid email or password' });
    }

    const isValid = await bcrypt.compare(password, user.passwordHash);
    if (!isValid) {
      return res.status(401).json({ message: 'Invalid email or password' });
    }

    const role = user.role || 'passenger';
    const userId = String(user._id);
    const token = jwt.sign(
      { userId, email: user.email, role },
      getJwtSecret(),
      { expiresIn: '7d' }
    );

    res.json({
      message: 'Login successful',
      token,
      user: sanitizeUser(user)
    });
  } catch (error: any) {
    res.status(500).json({ message: error.message });
  }
}

export async function getProfile(req: AuthRequest, res: Response) {
  try {
    const userId = req.user?.userId;
    if (!userId) {
      return res.status(401).json({ message: 'Authentication required.' });
    }
    const user = await UserModel.findById(userId).lean();
    if (!user) return res.status(404).json({ message: 'User not found' });

    res.json(sanitizeUser(user));
  } catch (error: any) {
    res.status(500).json({ message: error.message });
  }
}

export async function updateProfile(req: AuthRequest, res: Response) {
  try {
    const userId = req.user?.userId;
    if (!userId) {
      return res.status(401).json({ message: 'Authentication required.' });
    }
    const user = await UserModel.findById(userId);
    if (!user) return res.status(404).json({ message: 'User not found' });

    const { name, phone, profilePhoto } = req.body;
    if (name) user.name = String(name).trim();
    if (phone !== undefined) user.phone = String(phone).trim();
    if (profilePhoto !== undefined) user.profilePhoto = profilePhoto;

    await user.save();
    res.json({ message: 'Profile updated successfully', user: sanitizeUser(user) });
  } catch (error: any) {
    res.status(500).json({ message: error.message });
  }
}
