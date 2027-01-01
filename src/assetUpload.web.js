export async function uploadAsset(uri, url, { mimeType, headers, maxBytes, method = 'POST' }) {
  const source = await fetch(uri);
  if (!source.ok) throw new Error('Could not read the selected file in this browser.');
  const blob = await source.blob();
  if (!blob.size || blob.size > maxBytes) throw new Error('The selected file is empty or exceeds its size limit.');
  const response = await fetch(url, { method, headers: { ...headers, 'Content-Type': mimeType }, body: blob });
  return { status: response.status, body: await response.text(), size: blob.size };
}
