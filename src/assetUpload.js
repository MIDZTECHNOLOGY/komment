import { File, UploadType } from 'expo-file-system';

export async function uploadAsset(uri, url, { mimeType, headers, maxBytes, method = 'POST' }) {
  const file = new File(uri);
  if (!file.size || file.size > maxBytes) throw new Error('The selected file is empty or exceeds its size limit.');
  const result = await file.upload(url, {
    httpMethod: method, uploadType: UploadType.BINARY_CONTENT, mimeType, headers,
  });
  return { status: result.status, body: result.body, size: file.size };
}
