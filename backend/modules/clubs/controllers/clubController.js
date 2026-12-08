import { Club } from '../models/Club.js';
import { Event } from '../../events/models/Event.js';

export const getClubs = async (req, res) => {
  try {
    const clubs = await Club.find({})
      .populate('createdBy', 'name email role')
      .sort({ createdAt: -1, name: 1 });
    res.json(clubs);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Internal server error' });
  }
};

export const createClub = async (req, res) => {
  try {
    const {
      name,
      branch,
      clubIncharge,
      facultyManager,
      vision,
      description,
      meetingTime,
      recruiting,
      recruitmentNote,
    } = req.body;

    if (!name || !String(name).trim()) {
      return res.status(400).json({ message: 'Club name is required' });
    }

    const resolvedManager = facultyManager || req.user?.name || 'Faculty Advisor';
    const club = await Club.create({
      name: String(name).trim(),
      branch: branch || 'Electronics & Communication (ECE)',
      clubIncharge: clubIncharge || 'Student Lead',
      facultyManager: resolvedManager,
      vision: vision || '',
      description: description || '',
      meetingTime: meetingTime || '',
      recruiting: recruiting !== undefined ? Boolean(recruiting) : true,
      recruitmentNote: recruitmentNote || 'Open for student applications',
      createdBy: req.userId,
    });

    // Automatically announce new club in Student Announcements & Admin Events
    await Event.create({
      title: `New Club Created: ${club.name}`,
      description: `${club.vision || club.description || 'A new student club has been launched.'} | Club Incharge: ${club.clubIncharge} | Managed by: ${resolvedManager}`,
      date: new Date(),
      time: '10:00 AM',
      venue: club.meetingTime || 'Campus',
      priority: 'Medium',
      category: 'Club',
      scope: 'campus',
      createdBy: req.userId,
      reminderEnabled: false,
    }).catch((e) => console.warn('Club announcement creation warning:', e.message));

    const populated = await Club.findById(club._id).populate('createdBy', 'name email role');
    res.status(201).json(populated);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Internal server error' });
  }
};

export const addClubEvent = async (req, res) => {
  try {
    const { title, category, date, venue, description } = req.body;
    if (!title || !date) {
      return res.status(400).json({ message: 'Event title and date are required' });
    }
    const club = await Club.findById(req.params.id);
    if (!club) return res.status(404).json({ message: 'Club not found' });

    if (req.userRole === 'teacher' && String(club.createdBy) !== String(req.userId)) {
      return res.status(403).json({ message: 'Only the club advisor or admin can add events' });
    }

    club.upcomingEvents.push({
      title: String(title).trim(),
      category: category || 'Hackathon',
      date: String(date).trim(),
      venue: venue || 'Campus Auditorium',
      description: description || '',
    });
    await club.save();

    // Also publish to Student Announcements & Admin Events
    await Event.create({
      title: `${club.name}: ${title}`,
      description: description || `${category || 'Club Event'} organized by ${club.name}.`,
      date: new Date(),
      time: '10:00 AM',
      venue: venue || 'Campus Auditorium',
      priority: 'Medium',
      category: category || 'Club',
      scope: 'campus',
      createdBy: req.userId,
      reminderEnabled: false,
    }).catch(() => {});

    const updated = await Club.findById(club._id).populate('createdBy', 'name email role');
    res.status(201).json(updated);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Failed to add club event' });
  }
};

export const updateRecruitment = async (req, res) => {
  try {
    const club = await Club.findById(req.params.id);
    if (!club) return res.status(404).json({ message: 'Club not found' });
    if (req.userRole === 'teacher' && String(club.createdBy) !== String(req.userId)) {
      return res.status(403).json({ message: 'Not allowed' });
    }
    if (req.body.recruiting !== undefined) club.recruiting = Boolean(req.body.recruiting);
    if (req.body.recruitmentNote !== undefined) club.recruitmentNote = String(req.body.recruitmentNote);
    await club.save();
    const updated = await Club.findById(club._id).populate('createdBy', 'name email role');
    res.json(updated);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Failed to update recruitment settings' });
  }
};

export const applyToClub = async (req, res) => {
  try {
    const club = await Club.findById(req.params.id);
    if (!club) return res.status(404).json({ message: 'Club not found' });
    if (!club.recruiting) {
      return res.status(400).json({ message: 'Recruitment is currently closed for this club' });
    }

    const alreadyApplied = club.applications.some(
      (a) => String(a.studentId) === String(req.userId)
    );
    if (alreadyApplied) {
      return res.status(409).json({ message: 'You have already applied to this club' });
    }

    const { fullName, studentId: studentUsn, branchSem, rolePreference, skills } = req.body;
    club.applications.push({
      studentId: req.userId,
      fullName: fullName || req.user?.name || 'Student',
      studentUsn: studentUsn || req.user?.studentId || '',
      branchSem: branchSem || 'ECE',
      rolePreference: rolePreference || 'Technical / Core',
      skills: skills || '',
      status: 'pending',
    });
    await club.save();

    const updated = await Club.findById(club._id).populate('createdBy', 'name email role');
    res.status(201).json(updated);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Failed to submit application' });
  }
};

export const updateApplicationStatus = async (req, res) => {
  try {
    const { status } = req.body;
    if (!['accepted', 'rejected', 'pending'].includes(status)) {
      return res.status(400).json({ message: 'Invalid application status' });
    }
    const club = await Club.findById(req.params.id);
    if (!club) return res.status(404).json({ message: 'Club not found' });
    if (req.userRole === 'teacher' && String(club.createdBy) !== String(req.userId)) {
      return res.status(403).json({ message: 'Not allowed' });
    }

    const app = club.applications.id(req.params.appId);
    if (!app) return res.status(404).json({ message: 'Application not found' });
    app.status = status;

    if (status === 'accepted' && app.studentId && !club.members.includes(app.studentId)) {
      club.members.push(app.studentId);
    }
    await club.save();

    const updated = await Club.findById(club._id).populate('createdBy', 'name email role');
    res.json(updated);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Failed to update application' });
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
