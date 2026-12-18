// portfolio/portfolio.utils.ts

/**
 * Like Promise.all(items.map(worker)), but never runs more than `limit`
 * workers at once. Results keep the order of `items`.
 *
 * Workers are expected to handle their own errors; if one throws, the returned
 * promise rejects, exactly like Promise.all.
 */
export async function mapWithConcurrency<T, R>(
  items: readonly T[],
  limit: number,
  worker: (item: T, index: number) => Promise<R>,
): Promise<R[]> {
  const results = new Array<R>(items.length);
  let next = 0;

  const run = async (): Promise<void> => {
    while (next < items.length) {
      const index = next++;
      results[index] = await worker(items[index], index);
    }
  };

  const lanes = Math.max(1, Math.min(limit, items.length));
  await Promise.all(Array.from({ length: lanes }, run));

  return results;
}