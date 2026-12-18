// insight/insight.constants.ts

/**
 * Age (days) from which a flock is treated as an adult for benchmark
 * purposes. Mirrors BenchmarkService's production ramp end (day 140).
 *
 * Static benchmark bands (feed, kienyeji/breeder weight, breeder
 * production) describe ADULT birds. Before this age they are not
 * applicable and the extractor will not compare against them.
 */
export const ADULT_AGE_DAYS = 140;