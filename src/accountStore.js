import { File, Paths } from 'expo-file-system';

const accountFile = () => new File(Paths.document, 'komment-account.json');

export function loadAccountId() {
  try {
    const file = accountFile();
    if (!file.exists) return null;
    const saved = JSON.parse(file.textSync());
    return typeof saved.personId === 'string' ? saved.personId : null;
  } catch { return null; }
}

export function saveAccountId(personId) {
  try {
    const file = accountFile();
    if (!file.exists) file.create();
    file.write(JSON.stringify({ personId: typeof personId === 'string' ? personId : null }));
    return true;
  } catch { return false; }
}
