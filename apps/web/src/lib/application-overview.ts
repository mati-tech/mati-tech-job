export type ApplicationPlan = {
  id: string;
  title: string;
  company: string;
  status: string;
  next_action: string | null;
  follow_up_on: string | null;
};

export type ApplicationOverview = {
  overdue: ApplicationPlan[];
  dueSoon: ApplicationPlan[];
  missingNextAction: ApplicationPlan[];
};

const ACTIVE_STATUSES = new Set(["saved", "applied", "interviewing"]);

/** Classify active applications using ISO calendar dates, without local-time drift. */
export function getApplicationOverview(
  jobs: ApplicationPlan[],
  today: string,
): ApplicationOverview {
  const todayDate = new Date(`${today}T00:00:00.000Z`);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(today) || Number.isNaN(todayDate.valueOf()) ||
      todayDate.toISOString().slice(0, 10) !== today) {
    throw new Error("today must be a valid ISO calendar date");
  }

  const end = new Date(todayDate);
  end.setUTCDate(end.getUTCDate() + 7);
  const endDate = end.toISOString().slice(0, 10);
  const active = jobs.filter((job) => ACTIVE_STATUSES.has(job.status));

  return {
    overdue: active
      .filter((job) => Boolean(job.follow_up_on && job.follow_up_on < today))
      .sort((a, b) => (a.follow_up_on ?? "").localeCompare(b.follow_up_on ?? "")),
    dueSoon: active
      .filter((job) => Boolean(job.follow_up_on && job.follow_up_on >= today && job.follow_up_on <= endDate))
      .sort((a, b) => (a.follow_up_on ?? "").localeCompare(b.follow_up_on ?? "")),
    missingNextAction: active.filter((job) => !job.next_action?.trim()),
  };
}
