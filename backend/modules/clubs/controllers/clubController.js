import { Club } from '../models/Club.js';

export const getClubs = async (req, res) => {
  try {
    const clubs = await Club.find({})
      .populate('createdBy', 'name email role')
      .sort({ name: 1 });
    res.json(clubs);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Internal server error' });
  }
};

export const createClub = async (req, res) => {
  try {
    const { name, description, meetingTime } = req.body;
    const club = await Club.create({
      name,
      description,
      meetingTime,
      createdBy: req.userId,
    });
    res.status(201).json(club);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Internal server error' });
  }
};

export const joinClub = async (req, res) => {
  try {
    const club = await Club.findById(req.params.id);
    if (!club) return res.status(404).json({ message: 'Club not found' });
    if (!club.members.includes(req.userId)) {
      club.members.push(req.userId);
      await club.save();
    }
    const updated = await Club.findById(req.params.id).populate('createdBy', 'name email role');
    res.json(updated);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Internal server error' });
  }
};

export const deleteClub = async (req, res) => {
  try {
    const club = await Club.findById(req.params.id);
    if (!club) return res.status(404).json({ message: 'Club not found' });
    if (req.userRole !== 'admin' && String(club.createdBy) !== String(req.userId)) {
      return res.status(403).json({ message: 'Not allowed' });
    }
    await club.deleteOne();
    res.json({ message: 'Club deleted successfully' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Internal server error' });
  }
};
