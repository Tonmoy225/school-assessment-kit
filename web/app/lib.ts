export const API = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:4000';

export async function api(path: string, method = 'GET', body?: unknown) {
  const res = await fetch(API + path, {
    method,
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${localStorage.getItem('token')}`,
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = await res.json();
  if (!res.ok) {
    if (res.status === 401 && path !== '/auth/login') window.location.href = '/';
    throw new Error([data.message].flat().join(', '));
  }
  return data;
}
