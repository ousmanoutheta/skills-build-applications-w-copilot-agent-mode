import { useEffect, useState } from 'react';
import { getJson } from '../api/client.js';
import { CapabilityCard } from './CapabilityCard.js';

type Suggestion = { title: string; reason: string };

const userEmail = 'mona@example.com';

export default function Workouts() {
  const [suggestions, setSuggestions] = useState<Suggestion[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    getJson<{ suggestions: Suggestion[] }>(`/api/workouts/suggestions/${encodeURIComponent(userEmail)}`)
      .then((data) => active && setSuggestions(data.suggestions))
      .catch((requestError: Error) => active && setError(requestError.message))
      .finally(() => active && setLoading(false));
    return () => { active = false; };
  }, []);

  return <CapabilityCard
    title="Workout suggestions"
    description="Recommend workouts from activity patterns."
    loading={loading}
    error={error}
    isEmpty={suggestions.length === 0}
    emptyText="No workout suggestions found."
  >
    <ul className="list-group">
      {suggestions.map((suggestion, index) => <li className="list-group-item" key={index}>
        <strong>{suggestion.title}</strong> — {suggestion.reason}
      </li>)}
    </ul>
  </CapabilityCard>;
}
