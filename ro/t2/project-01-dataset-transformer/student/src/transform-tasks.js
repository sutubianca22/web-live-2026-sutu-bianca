export function transformTasks(tasks, options = {}) {
  if (!Array.isArray(tasks)) {
    throw new TypeError('tasks trebuie să fie un tablou');
  }

  const { owner = null, minimumEstimate = 0 } = options;

  const selected = tasks
    .filter(
      (task) =>
        task.status === 'open' &&
        task.estimate >= minimumEstimate &&
        (owner === null || task.owner === owner),
    )
    .map((task) => ({
      id: task.id,
      title: task.title.trim(),
      owner: task.owner,
      estimate: task.estimate,
    }))
    .sort((a, b) => b.estimate - a.estimate || a.id.localeCompare(b.id));

  return {
    tasks: selected,
    count: selected.length,
    totalEstimate: selected.reduce((sum, task) => sum + task.estimate, 0),
    owners: [...new Set(selected.map((task) => task.owner))].sort(),
  };
}