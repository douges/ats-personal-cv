const normalize = (value) =>
  value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();

export function getMatch(job, profile) {
  const skills = profile.skills.map(normalize);
  const matchingSkills = job.skills.filter((skill) => skills.includes(normalize(skill)));
  const skillScore = job.skills.length
    ? (matchingSkills.length / job.skills.length) * 85
    : 0;
  const roleMatch = normalize(job.role).includes(normalize(profile.targetRole.split(" ")[0]));
  const score = Math.min(98, Math.round(skillScore + (roleMatch ? 15 : 0)));

  return {
    score,
    matchingSkills,
    missingSkills: job.skills.filter((skill) => !matchingSkills.includes(skill)),
  };
}

export function searchJobs(jobs, profile, query = "", location = "", sort = "match") {
  const normalizedQuery = normalize(query);
  const normalizedLocation = normalize(location);
  const results = jobs
    .filter((job) => {
      const searchable = normalize(
        [job.role, job.company, ...job.skills, job.summary].join(" "),
      );
      const locationText = normalize(job.location);
      return (
        (!normalizedQuery || searchable.includes(normalizedQuery)) &&
        (!normalizedLocation || locationText.includes(normalizedLocation))
      );
    })
    .map((job) => ({ ...job, match: getMatch(job, profile) }));

  return results.sort((left, right) => {
    if (sort === "recent") {
      const daysSincePosting = (job) =>
        Number.parseInt(job.age.match(/\d+/)?.[0] ?? "0", 10);

      return daysSincePosting(left) - daysSincePosting(right);
    }

    return right.match.score - left.match.score;
  });
}
