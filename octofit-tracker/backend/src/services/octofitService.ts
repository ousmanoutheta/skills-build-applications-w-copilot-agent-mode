import { Activity, Team, User, Workout } from '../models/index.js';
import mongoose from 'mongoose';

export async function listActivities() {
  return Activity.find().lean();
}

export async function createActivity(input: unknown) {
  if (!input || typeof input !== 'object') {
    throw Object.assign(new Error('Invalid activity input'), { status: 400 });
  }

  const { userId, teamId, type, minutes } = input as {
    userId?: unknown;
    teamId?: unknown;
    type?: unknown;
    minutes?: unknown;
  };

  if (
    typeof userId !== 'string'
    || typeof teamId !== 'string'
    || typeof type !== 'string'
    || type.trim().length === 0
    || typeof minutes !== 'number'
    || !Number.isFinite(minutes)
    || minutes < 1
    || !mongoose.isValidObjectId(userId)
    || !mongoose.isValidObjectId(teamId)
  ) {
    throw Object.assign(new Error('Invalid activity input'), { status: 400 });
  }

  const [user, team] = await Promise.all([
    User.findById(userId).lean(),
    Team.findById(teamId).lean(),
  ]);

  if (!user || !team) {
    throw Object.assign(new Error('User or team not found'), { status: 404 });
  }

  return Activity.create({
    user: user._id,
    team: team._id,
    type: type.trim(),
    minutes,
    points: minutes,
    occurredAt: new Date(),
  });
}

export async function listTeams() {
  return Team.find().lean();
}

export async function createTeam(input: unknown) {
  if (!input || typeof input !== 'object') {
    throw Object.assign(new Error('Invalid team input'), { status: 400 });
  }

  const { name, mascot, members = [] } = input as {
    name?: unknown;
    mascot?: unknown;
    members?: unknown;
  };

  if (
    typeof name !== 'string'
    || name.trim().length === 0
    || typeof mascot !== 'string'
    || mascot.trim().length === 0
    || !Array.isArray(members)
  ) {
    throw Object.assign(new Error('Invalid team input'), { status: 400 });
  }

  if (!members.every((memberId) => typeof memberId === 'string' && mongoose.isValidObjectId(memberId))) {
    throw Object.assign(new Error('Invalid team member id'), { status: 400 });
  }

  const uniqueMemberIds = [...new Set(members as string[])];
  const existingMembers = await User.find({ _id: { $in: uniqueMemberIds } }).lean();
  if (existingMembers.length !== uniqueMemberIds.length) {
    throw Object.assign(new Error('Team member not found'), { status: 404 });
  }

  const team = await Team.create({
    name: name.trim(),
    mascot: mascot.trim(),
    members: uniqueMemberIds,
  });

  await User.updateMany(
    { _id: { $in: uniqueMemberIds } },
    { $set: { team: team._id } },
  );

  return team;
}

export async function getLeaderboard() {
  const entries = await Activity.aggregate([
    {
      $group: {
        _id: '$team',
        totalPoints: { $sum: '$points' },
      },
    },
    {
      $lookup: {
        from: Team.collection.name,
        localField: '_id',
        foreignField: '_id',
        as: 'team',
      },
    },
    { $unwind: '$team' },
    { $sort: { totalPoints: -1, 'team.name': 1 } },
  ]);

  return entries.map((entry, index) => ({
    teamName: entry.team.name,
    totalPoints: entry.totalPoints,
    rank: index + 1,
  }));
}

export async function suggestWorkouts(userEmail: string) {
  if (typeof userEmail !== 'string' || userEmail.trim().length === 0) {
    throw Object.assign(new Error('User not found'), { status: 404 });
  }

  const user = await User.findOne({ email: userEmail.trim().toLowerCase() }).lean();
  if (!user) {
    throw Object.assign(new Error('User not found'), { status: 404 });
  }

  const activities = await Activity.find({ user: user._id }).lean();
  const activityTypes = activities.reduce<Record<string, number>>((counts, activity) => {
    const type = String(activity.type).toLowerCase();
    counts[type] = (counts[type] ?? 0) + 1;
    return counts;
  }, {});

  const mostFrequentType = Object.entries(activityTypes)
    .sort((a, b) => b[1] - a[1])[0]?.[0];

  const focus =
    mostFrequentType === 'strength'
      ? 'strength'
      : mostFrequentType === 'run' || mostFrequentType === 'cycle'
        ? 'endurance'
        : String(user.fitnessGoal).toLowerCase();

  const workouts = await Workout.find({ focus }).lean();
  const fallback = workouts.length === 0 ? await Workout.find().lean() : workouts;
  const reason = mostFrequentType
    ? `Matches your ${focus} goal and recent ${mostFrequentType} activity`
    : `Matches your ${focus} activity goal`;

  return fallback.map((workout) => ({ ...workout, reason }));
}

export { User };
