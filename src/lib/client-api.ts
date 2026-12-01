export async function postJson<TResponse, TBody = unknown>(
  url: string,
  body: TBody
): Promise<TResponse> {
  const response = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });

  const data = await response.json().catch(() => null);
  if (!response.ok) {
    const message =
      (data && typeof data.error === 'string' && data.error) ||
      `Request failed (${response.status})`;
    throw new Error(message);
  }

  return data as TResponse;
}

export async function postFormData<TResponse>(
  url: string,
  formData: FormData
): Promise<TResponse> {
  const response = await fetch(url, {
    method: 'POST',
    body: formData,
  });

  const data = await response.json().catch(() => null);
  if (!response.ok) {
    const message =
      (data && typeof data.error === 'string' && data.error) ||
      `Upload failed (${response.status})`;
    throw new Error(message);
  }

  return data as TResponse;
}
