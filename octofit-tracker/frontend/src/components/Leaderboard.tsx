import { useEffect, useState } from 'react';
import { getJson } from '../api/client.js';
import { CapabilityCard } from './CapabilityCard.js';

type Ranking = { teamName: string; totalPoints: number; rank: number };

export default function Leaderboard() {
  const [leaderboard, setLeaderboard] = useState<Ranking[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    getJson<{ leaderboard: Ranking[] }>('/api/leaderboard')
      .then((data) => active && setLeaderboard(data.leaderboard))
      .catch((requestError: Error) => active && setError(requestError.message))
      .finally(() => active && setLoading(false));
    return () => { active = false; };
  }, []);

  return <CapabilityCard
    title="Leaderboard"
    description="Compare team point totals."
    loading={loading}
    error={error}
    isEmpty={leaderboard.length === 0}
    emptyText="No leaderboard rankings found."
  >
    <ol className="list-group list-group-numbered">
      {leaderboard.map((entry) => <li className="list-group-item d-flex justify-content-between" key={entry.rank}>
        <strong>{entry.teamName}</strong><span>{entry.totalPoints} points</span>
      </li>)}
    </ol>
  </CapabilityCard>;
}
