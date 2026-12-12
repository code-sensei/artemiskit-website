/** Blog categories, in display order. Keys are the URL slugs. */
export const CATEGORIES = {
  news: { label: 'News & analysis', description: 'What changed in AI safety, assurance and governance, and what to check because of it. Every post links its sources.' },
  evaluations: { label: 'Evaluations', description: 'What we found when we tested a model on a defined job, with the method and the numbers.' },
  guides: { label: 'Guides', description: 'How to write down the job, test it and read the evidence.' },
  releases: { label: 'Releases', description: 'What changed in ArtemisKit and how to use it.' },
};

/**
 * Posts are written ahead and carry the date they should appear. A post is public once it is not a
 * draft and its date has arrived (00:00 UTC), so a daily rebuild publishes the next one.
 * @param {{ draft?: boolean, pubDate: Date }} data
 * @param {{ now?: Date, includeScheduled?: boolean }} [options]
 */
export function isPublished(data, { now = new Date(), includeScheduled = false } = {}) {
  if (data.draft) return false;
  return includeScheduled || data.pubDate.valueOf() <= now.valueOf();
}
