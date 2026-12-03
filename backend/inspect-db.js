import './loadEnv.js';
import { connectDB } from './config/db.js';
import { User } from './modules/auth/models/User.js';
import { Event } from './modules/events/models/Event.js';
import fs from 'fs';
import mongoose from 'mongoose';

async function run() {
  try {
    await connectDB();
    const users = await User.find({}).select('name email role isActive');
    const events = await Event.find({});
    
    const dbState = {
      users,
      events
    };
    
    fs.writeFileSync('inspect-db-report.json', JSON.stringify(dbState, null, 2));
    console.log('Database inspection complete. Written to inspect-db-report.json');
  } catch (err) {
    console.error(err);
  } finally {
    await mongoose.disconnect();
  }
}

run();
