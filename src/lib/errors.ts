export function getApiErrorMessage(
  error: unknown,
  fallback = "Something went wrong"
): string {
  const err = error as any;
  const data = err?.response?.data;

  if (Array.isArray(data?.message) && data.message.length > 0) {
    return String(data.message[0]);
  }

  if (typeof data?.message === "string" && data.message.trim()) {
    return data.message;
  }

  if (typeof err?.message === "string" && err.message.trim()) {
    return err.message;
  }

  return fallback;
}

