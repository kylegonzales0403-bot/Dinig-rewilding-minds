import { useMemo, useState } from 'react';
import { MessageCircle, Search, Sparkles, Users } from 'lucide-react';
import { COORDS, initials } from '@/data/dinig';
import type { Peer } from '@/hooks/usePresence';
import { contrastTextColor } from '@/lib/utils';

type Person = {
  id: string;
  name: string;
  role: string;
  team: string;
  color: string;
  teamColor: string;
  peer?: Peer;
};

type Props = {
  peers: Peer[];
  selectedId: string | null;
  query: string;
  onQuery: (query: string) => void;
  onSelect: (id: string) => void;
  onMessage: (name: string) => void;
  onKudos: (name: string) => void;
};

const hashColor = (name: string) => {
  const hue = [...name].reduce((sum, char) => sum + char.charCodeAt(0) * 7, 0) % 360;
  return `hsl(${hue} 48% 42%)`;
};

export default function PeopleDirectory({ peers, selectedId, query, onQuery, onSelect, onMessage, onKudos }: Props) {
  const [team, setTeam] = useState('All teams');
  const directory = useMemo<Person[]>(() => {
    const known = new Set(COORDS.map((person) => person.name.toLowerCase()));
    const roster = COORDS.map((person) => ({
      id: person.id,
      name: person.name,
      role: person.role,
      team: person.team,
      color: person.color,
      teamColor: person.teamColor,
      peer: peers.find((peer) => peer.name.toLowerCase() === person.name.toLowerCase()),
    }));
    peers.filter((peer) => !known.has(peer.name.toLowerCase())).forEach((peer) => {
      roster.push({
        id: peer.avatar,
        name: peer.name,
        role: peer.role === 'Management' ? 'Management' : peer.role === 'Manager' ? 'HR Manager / Supervisor' : 'HR Coordinator',
        team: 'DINIG',
        color: hashColor(peer.name),
        teamColor: '#7A5261',
        peer,
      });
    });
    return roster;
  }, [peers]);

  const teams = useMemo(() => ['All teams', ...new Set(directory.map((person) => person.team))], [directory]);
  const filtered = directory.filter((person) => {
    const matchesQuery = `${person.name} ${person.role} ${person.team}`.toLowerCase().includes(query.trim().toLowerCase());
    const matchesTeam = team === 'All teams' || person.team === team;
    return matchesQuery && matchesTeam;
  });
  const activeCount = directory.filter((person) => person.peer && person.peer.status !== 'away').length;

  return (
    <section aria-labelledby="people-title" className="space-y-5">
      <header className="people-heading">
        <div>
          <p className="people-eyebrow">Your workspace</p>
          <h1 id="people-title" className="mt-1 text-3xl font-bold tracking-tight text-[#2B1A20] sm:text-4xl">People</h1>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-[#6B5960]">Find a teammate, check their availability, and start a conversation or send recognition.</p>
        </div>
        <div className="people-count" aria-live="polite">
          <span className="people-count-icon"><Users size={18} /></span>
          <span><strong>{activeCount}</strong><small>active now</small></span>
        </div>
      </header>

      <div className="people-controls">
        <label className="people-search">
          <Search size={17} aria-hidden="true" />
          <input value={query} onChange={(event) => onQuery(event.target.value)} placeholder="Search people, roles, or teams" />
          <span className="sr-only">Search people, roles, or teams</span>
        </label>
        <div className="people-filters" aria-label="Filter by team">
          {teams.map((name) => (
            <button key={name} type="button" aria-pressed={team === name} onClick={() => setTeam(name)} className="people-filter">
              {name}
            </button>
          ))}
        </div>
      </div>

      {filtered.length ? (
        <div className="people-grid">
          {filtered.map((person) => {
            const active = !!person.peer && person.peer.status !== 'away';
            const self = !!person.peer?.self;
            const selected = selectedId === person.id;
            return (
              <article key={person.id} className={`people-card ${selected ? 'is-selected' : ''}`}>
                <button type="button" className="people-card-main" onClick={() => onSelect(person.id)} aria-pressed={selected}>
                  <span className="people-avatar" style={{ backgroundColor: person.color, color: contrastTextColor(person.color) }}>{initials(person.name)}</span>
                  <span className={`people-status ${active ? 'is-active' : ''}`} aria-label={active ? 'Active now' : person.peer ? 'Away' : 'Not active'} />
                  <span className="people-person-copy">
                    <strong>{person.name}{self && <span className="people-you">You</span>}</strong>
                    <span>{person.role}</span>
                  </span>
                </button>
                <div className="people-card-meta">
                  <span className="people-team"><i style={{ backgroundColor: person.teamColor }} />{person.team}</span>
                  <span className={`people-availability ${active ? 'is-active' : ''}`}>{active ? 'Active now' : person.peer ? 'Away' : 'Not active'}</span>
                </div>
                <div className="people-card-actions">
                  <button type="button" onClick={() => onMessage(person.name)} disabled={self} className="people-message">
                    <MessageCircle size={15} />Message
                  </button>
                  <button type="button" onClick={() => onKudos(person.name)} disabled={self} className="people-kudos" aria-label={`Send kudos to ${person.name}`}>
                    <Sparkles size={15} /><span className="sr-only">Send kudos</span>
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      ) : (
        <div className="people-empty">
          <Users size={22} />
          <strong>No teammates match your search</strong>
          <span>Try a different name, role, or team.</span>
        </div>
      )}
    </section>
  );
}
