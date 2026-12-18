"use client";

import { useMemo, useState } from "react";
import Link from "next/link";

const sampleJobs = [
  {
    id: "sample-1",
    role: "Python Backend Engineer",
    company: "Example company",
    location: "Germany · Remote",
    type: "Full-time",
    match: 94,
    skills: ["Python", "FastAPI", "PostgreSQL"],
    note: "Strong overlap with your backend stack",
  },
  {
    id: "sample-2",
    role: "Junior Kotlin Developer",
    company: "Example company",
    location: "Netherlands · Hybrid",
    type: "Full-time",
    match: 89,
    skills: ["Kotlin", "Android", "REST APIs"],
    note: "Relevant mobile development experience",
  },
  {
    id: "sample-3",
    role: "Full-Stack Software Engineer",
    company: "Example company",
    location: "Europe · Remote",
    type: "Full-time",
    match: 86,
    skills: ["TypeScript", "Python", "SQL"],
    note: "Good match across frontend and backend",
  },
];

const navigation = [
  { label: "Overview", icon: "◫", active: true },
  { label: "Find jobs", icon: "⌕", active: false },
  { label: "CV library", icon: "▤", active: false },
  { label: "Applications", icon: "▣", active: false },
];

export default function HomePage() {
  const [query, setQuery] = useState("");
  const [activeNav, setActiveNav] = useState("Overview");
  const [darkMode, setDarkMode] = useState(true);
  const filteredJobs = useMemo(() => {
    const normalized = query.trim().toLowerCase();
    if (!normalized) return sampleJobs;
    return sampleJobs.filter((job) =>
      [job.role, job.company, job.location, ...job.skills]
        .join(" ")
        .toLowerCase()
        .includes(normalized),
    );
  }, [query]);

  return (
    <main className={darkMode ? "app-shell dark" : "app-shell light"}>
      <aside className="sidebar">
        <a className="brand" href="#" aria-label="Mati-Tech Jobs home">
          <span className="brand-mark">M</span>
          <span>Mati-Tech <b>Jobs</b></span>
        </a>

        <div className="workspace-label">WORKSPACE</div>
        <nav className="side-nav" aria-label="Main navigation">
          {navigation.map((item) => (
            <button
              className={activeNav === item.label ? "nav-item active" : "nav-item"}
              key={item.label}
              onClick={() => setActiveNav(item.label)}
              type="button"
            >
              <span className="nav-icon" aria-hidden="true">{item.icon}</span>
              {item.label}
              {item.label === "Applications" && <span className="nav-count">0</span>}
            </button>
          ))}
        </nav>

        <div className="sidebar-bottom">
          <div className="profile-card">
            <div className="avatar">M</div>
            <div className="profile-copy">
              <strong>Your profile</strong>
              <span>Set up your career profile</span>
            </div>
            <span className="profile-arrow">↗</span>
          </div>
          <div className="sidebar-foot">Built by Mati-Tech</div>
        </div>
      </aside>

      <section className="main-panel">
        <header className="topbar">
          <div className="breadcrumbs"><span>Workspace</span><i>/</i><strong>{activeNav}</strong></div>
          <div className="top-actions">
            <span className="demo-label"><span /> Preview workspace</span>
            <Link className="top-signin" href="/login">Sign in</Link>
            <button className="icon-button" onClick={() => setDarkMode((value) => !value)} type="button" aria-label="Toggle dark mode">
              {darkMode ? "☼" : "☾"}
            </button>
            <button className="user-chip" type="button" onClick={() => setActiveNav("Profile")}>M</button>
          </div>
        </header>

        <div className="content">
          <section className="welcome-row">
            <div>
              <div className="eyebrow">YOUR CAREER, IN ONE PLACE</div>
              <h1>Make your next move <span>count.</span></h1>
              <p className="welcome-subtitle">Find opportunities that fit your skills. Prepare applications with confidence. Keep every step organized.</p>
            </div>
            <button className="primary-button" onClick={() => setActiveNav("Find jobs")} type="button">
              <span>＋</span> Explore opportunities
            </button>
          </section>

          <section className="stat-grid" aria-label="Job search overview">
            <article className="stat-card">
              <div className="stat-top"><span>Saved jobs</span><span className="stat-icon">♡</span></div>
              <div className="stat-value">0</div>
              <div className="stat-caption">Build your shortlist</div>
            </article>
            <article className="stat-card">
              <div className="stat-top"><span>Applications</span><span className="stat-icon">↗</span></div>
              <div className="stat-value">0</div>
              <div className="stat-caption">Track every application</div>
            </article>
            <article className="stat-card">
              <div className="stat-top"><span>Profile strength</span><span className="stat-icon">◈</span></div>
              <div className="stat-value">—</div>
              <div className="stat-caption">Complete your profile to start</div>
            </article>
            <article className="stat-card accent-card">
              <div className="stat-top"><span>Next best step</span><span className="stat-icon">✦</span></div>
              <div className="stat-next">Add your CV</div>
              <div className="stat-caption">Unlock tailored job matches</div>
            </article>
          </section>

          <section className="jobs-section" id="jobs">
            <div className="section-heading">
              <div>
                <div className="eyebrow">DISCOVER YOUR NEXT ROLE</div>
                <h2>Recommended opportunities</h2>
                <p>Example roles show how matching will work once job sources are connected.</p>
              </div>
              <button className="text-button" onClick={() => setActiveNav("Find jobs")} type="button">View all jobs <span>→</span></button>
            </div>

            <div className="search-row">
              <label className="search-box">
                <span aria-hidden="true">⌕</span>
                <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search roles, skills, or locations..." />
                {query && <button type="button" onClick={() => setQuery("")} aria-label="Clear search">×</button>}
              </label>
              <button className="filter-button" type="button" onClick={() => setQuery("remote")}>Remote roles</button>
              <button className="filter-button" type="button" onClick={() => setQuery("Python")}>Python</button>
            </div>

            <div className="sample-notice"><span>i</span> Preview data only — these are illustrative examples, not live vacancies.</div>

            <div className="job-list">
              {filteredJobs.map((job) => (
                <article className="job-card" key={job.id}>
                  <div className="company-logo">{job.company.slice(0, 1)}</div>
                  <div className="job-main">
                    <div className="job-title-row"><h3>{job.role}</h3><span className="job-type">{job.type}</span></div>
                    <div className="job-meta">{job.company}<span>·</span>{job.location}</div>
                    <div className="skill-list">{job.skills.map((skill) => <span key={skill}>{skill}</span>)}</div>
                    <div className="job-note">{job.note}</div>
                  </div>
                  <div className="match-column">
                    <div className="match-score">{job.match}%</div>
                    <span>sample match</span>
                    <button type="button" onClick={() => setActiveNav("Find jobs")}>Details <span>→</span></button>
                  </div>
                </article>
              ))}
              {filteredJobs.length === 0 && <div className="empty-state">No preview roles match “{query}”. Try Python, Kotlin, or Europe.</div>}
            </div>
          </section>

          <footer className="page-footer">
            <span>© 2026 Mati-Tech Jobs</span>
            <span>Designed to make job searching clearer, safer, and more focused.</span>
          </footer>
        </div>
      </section>
    </main>
  );
}
