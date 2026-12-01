import type { Metadata } from 'next';
import Link from 'next/link';
import ProjectList from '@/components/ProjectList';
import { getDict, type Locale } from '@/i18n';
import { getProjects, toProjectCard } from '@/lib/content';

export async function generateMetadata({ params }: { params: Promise<{ locale: Locale }> }): Promise<Metadata> {
  const { locale } = await params;
  const d = getDict(locale).projects;
  return { title: d.title, description: d.lead, alternates: { languages: { vi: '/vi/projects', en: '/en/projects' } } };
}

export default async function ProjectsPage({ params }: { params: Promise<{ locale: Locale }> }) {
  const { locale } = await params;
  const d = getDict(locale);
  const dp = d.projects;
  const projects = (await getProjects()).map((p) => toProjectCard(p, locale, dp));
  return (
    <div className="page-enter">
      <header className="page-head container">
        <span className="eyebrow" data-reveal>VBamboo</span>
        <h1 className="page-head__title" data-reveal>{dp.title}</h1>
        <p className="lead page-head__lead" data-reveal style={{ '--d': '100ms' } as React.CSSProperties}>{dp.lead}</p>
      </header>
      <section className="projects">
        {projects.length ? (
          <ProjectList projects={projects} locale={locale} labels={{ all: dp.all, filter: dp.facts.type, types: dp.types }} />
        ) : (
          <div className="container stores__empty">
            <p className="prose">{dp.empty}</p>
            <Link href={`/${locale}/contact?type=project`} className="btn btn--ghost">{d.nav.contact}</Link>
          </div>
        )}
      </section>
    </div>
  );
}
