'use client';

import { useEffect, useState } from 'react';
import ProjectCard, { type CardProject } from './ProjectCard';

/** Project cards with a filter by project type (kept in the URL as ?type=). */
export default function ProjectList({ projects, locale, labels }: { projects: CardProject[]; locale: string; labels: { all: string; filter: string; types: Record<string, string> } }) {
  const [type, setType] = useState<string | null>(null);
  useEffect(() => {
    const read = () => setType(new URLSearchParams(window.location.search).get('type'));
    read();
    window.addEventListener('popstate', read);
    return () => window.removeEventListener('popstate', read);
  }, []);
  const choose = (t: string | null) => {
    const url = new URL(window.location.href);
    if (t) url.searchParams.set('type', t);
    else url.searchParams.delete('type');
    window.history.replaceState(window.history.state, '', url);
    setType(t);
  };
  const types = [...new Set(projects.map((p) => p.type))];
  const list = projects.filter((p) => !type || p.type === type);
  return (
    <>
      {types.length > 1 && (
        <div className="filters container" role="group" aria-label={labels.filter}>
          <div className="filters__chips">
            <button type="button" className="chip" aria-pressed={!type} onClick={() => choose(null)}>{labels.all}</button>
            {types.map((t) => (
              <button key={t} type="button" className="chip" aria-pressed={type === t} onClick={() => choose(t)}>{labels.types[t] ?? t}</button>
            ))}
          </div>
        </div>
      )}
      <div className="project-grid catalog__grid" key={type ?? 'all'}>
        {list.map((p, i) => (
          <ProjectCard key={p.slug} p={p} locale={locale} priority={i < 2} delay={(i % 2) * 80} />
        ))}
      </div>
    </>
  );
}
