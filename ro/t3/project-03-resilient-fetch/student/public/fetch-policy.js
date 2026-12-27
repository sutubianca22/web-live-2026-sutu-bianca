export async function singleAttempt(fetchImpl, url, signal) {
  let response;

  try {
    response = await fetchImpl(url, { signal });
  } catch (cause) {
    const error = new Error(cause.message, { cause });
    error.retryable = true;
    throw error;
  }

  if (!response.ok) {
    const error = new Error(`request failed: ${response.status}`);
    error.retryable = response.status >= 500;
    throw error;
  }

  return response.json();
}

export async function fetchWithPolicy(url, options = {}) {
  const {
    fetchImpl = fetch,
    timeoutMs = 1000,
    retries = 2,
    sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms)),
    createController = () => new AbortController(),
    setTimer = (callback, ms) => setTimeout(callback, ms),
    clearTimer = (id) => clearTimeout(id),
  } = options;

  const maxAttempts = retries + 1;

  for (let attempt = 1; ; attempt++) {
    const controller = createController();
    const timer = setTimer(() => controller.abort(), timeoutMs);

    try {
      return await singleAttempt(fetchImpl, url, controller.signal);
    } catch (error) {
      if (!error.retryable && !controller.signal.aborted) {
        throw error;
      }
      if (attempt === maxAttempts) {
        throw new Error(
          `request failed after ${attempt} attempts: ${error.message}`,
          { cause: error },
        );
      }
    } finally {
      clearTimer(timer);
    }

    await sleep(50 * 2 ** (attempt - 1));
  }
}