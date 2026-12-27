export async function loadDashboard({ fetchImpl = fetch, render }) {
  render({ state: "loading" });

  async function loadJson(path) {
    const response = await fetchImpl(path);
    if (!response.ok) {
      throw new Error(`request failed: ${path} (${response.status})`);
    }
    return response.json();
  }

  let model;
  try {
    const [profile, tasks, notices] = await Promise.all([
      loadJson("/data/profile.json"),
      loadJson("/data/tasks.json"),
      loadJson("/data/notices.json"),
    ]);
    model = {
      state: "success",
      profile,
      openTaskCount: tasks.filter((task) => task.status === "open").length,
      totalTaskCount: tasks.length,
      notices,
    };
  } catch (error) {
    model = { state: "error", message: error.message };
  }

  render(model);
  return model;
}