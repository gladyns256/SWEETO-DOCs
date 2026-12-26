export type JobStage = 'saved' | 'applied' | 'interview' | 'offer' | 'rejected';

export interface TrackedJobApplication {
  id: string;
  company: string;
  role: string;
  location: string;
  workType: string;
  salary: string;
  url: string;
  stage: JobStage;
  appliedDate: string;
  notes: string;
  updatedAt: string;
}

const storageKeyForUser = (userId?: string) =>
  `vellum_job_tracker_v1_${userId || 'guest'}`;

export function loadTrackedJobs(userId?: string): TrackedJobApplication[] {
  try {
    const raw = localStorage.getItem(storageKeyForUser(userId));
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item): item is TrackedJobApplication =>
        Boolean(item && typeof item.id === 'string' && typeof item.role === 'string')
    );
  } catch {
    return [];
  }
}

export function saveTrackedJobs(
  jobs: TrackedJobApplication[],
  userId?: string
): void {
  try {
    localStorage.setItem(storageKeyForUser(userId), JSON.stringify(jobs));
  } catch {
    // Ignore storage quota errors
  }
}

export function createTrackedJob(
  input: Partial<TrackedJobApplication> & { role: string; company: string }
): TrackedJobApplication {
  const now = new Date().toISOString();
  return {
    id: `trk_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`,
    company: input.company.trim(),
    role: input.role.trim(),
    location: (input.location || '').trim(),
    workType: (input.workType || 'On-site').trim(),
    salary: (input.salary || '').trim(),
    url: (input.url || '').trim(),
    stage: input.stage || 'saved',
    appliedDate: input.appliedDate || now.slice(0, 10),
    notes: (input.notes || '').trim(),
    updatedAt: now,
  };
}
