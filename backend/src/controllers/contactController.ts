import { Response } from 'express';
import mongoose from 'mongoose';
import { AuthRequest } from '../middleware/authMiddleware';
import { TrustedContactModel } from '../models/db';

export async function getContacts(req: AuthRequest, res: Response) {
  try {
    const userId = req.user?.userId;
    if (!userId) return res.status(401).json({ message: 'Authentication required.' });
    const contacts = await TrustedContactModel.find({ userId }).sort({ isPrimary: -1, createdAt: 1 }).lean();
    res.json(contacts);
  } catch (error: any) {
    res.status(500).json({ message: error.message });
  }
}

export async function addContact(req: AuthRequest, res: Response) {
  try {
    const userId = req.user?.userId;
    if (!userId) return res.status(401).json({ message: 'Authentication required.' });
    const { name, phone, relationship, isPrimary } = req.body;
    if (!name || !phone) {
      return res.status(400).json({ message: 'Name and phone number are required' });
    }

    if (isPrimary) {
      await TrustedContactModel.updateMany({ userId }, { isPrimary: false });
    }

    const userContactsCount = await TrustedContactModel.countDocuments({ userId });
    const newContact = await TrustedContactModel.create({
      userId,
      name,
      phone,
      relationship: relationship || 'Friend',
      isPrimary: isPrimary ?? userContactsCount === 0
    });

    res.status(201).json(newContact);
  } catch (error: any) {
    res.status(500).json({ message: error.message });
  }
}

export async function updateContact(req: AuthRequest, res: Response) {
  try {
    const userId = req.user?.userId;
    if (!userId) return res.status(401).json({ message: 'Authentication required.' });
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(404).json({ message: 'Contact not found' });
    }

    const contact = await TrustedContactModel.findById(id);
    if (!contact) return res.status(404).json({ message: 'Contact not found' });
    if (String(contact.userId) !== userId) {
      return res.status(403).json({ message: 'Forbidden: you do not have access to this contact.' });
    }

    const { name, phone, relationship, isPrimary } = req.body;
    if (name) contact.name = name;
    if (phone) contact.phone = phone;
    if (relationship) contact.relationship = relationship;

    if (isPrimary !== undefined) {
      if (isPrimary) {
        await TrustedContactModel.updateMany({ userId: contact.userId }, { isPrimary: false });
      }
      contact.isPrimary = isPrimary;
    }

    await contact.save();
    res.json(contact);
  } catch (error: any) {
    res.status(500).json({ message: error.message });
  }
}

export async function deleteContact(req: AuthRequest, res: Response) {
  try {
    const userId = req.user?.userId;
    if (!userId) return res.status(401).json({ message: 'Authentication required.' });
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(404).json({ message: 'Contact not found' });
    }

    const contact = await TrustedContactModel.findById(id);
    if (!contact) {
      return res.status(404).json({ message: 'Contact not found' });
    }
    if (String(contact.userId) !== userId) {
      return res.status(403).json({ message: 'Forbidden: you do not have access to this contact.' });
    }

    await contact.deleteOne();
    res.json({ message: 'Contact removed successfully' });
  } catch (error: any) {
    res.status(500).json({ message: error.message });
  }
}
