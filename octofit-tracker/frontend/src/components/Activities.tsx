import { useEffect, useState } from 'react';
import { getJson } from '../api/client.js';
import { CapabilityCard } from './CapabilityCard.js';

type Activity = { type: string; minutes: number; points: number };

export default function Activities() {
  const [activities, setActivities] = useState<Activity[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    getJson<{ activities: Activity[] }>('/api/activities')
      .then((data) => active && setActivities(data.activities))
      .catch((requestError: Error) => active && setError(requestError.message))
      .finally(() => active && setLoading(false));
    return () => { active = false; };
  }, []);

  return <CapabilityCard
    title="Activities"
    description="Track student activity minutes and points."
    loading={loading}
    error={error}
    isEmpty={activities.length === 0}
    emptyText="No activities found."
  >
    <ul className="list-group">
      {activities.map((activity, index) => <li className="list-group-item" key={index}>
        <strong>{activity.type}</strong> — {activity.minutes} minutes ({activity.points} points)
      </li>)}
    </ul>
  </CapabilityCard>;
}
