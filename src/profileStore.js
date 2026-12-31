import { File, Paths } from 'expo-file-system';

const profilesFile = () => new File(Paths.document, 'komment-profiles.json');

export function loadProfiles() {
  try {
    const file = profilesFile();
    if (!file.exists) return {};
    const saved = JSON.parse(file.textSync());
    return saved && typeof saved === 'object' && !Array.isArray(saved) ? saved : {};
  } catch { return {}; }
}

export function saveProfiles(profiles) {
  try {
    const file = profilesFile();
    if (!file.exists) file.create();
    file.write(JSON.stringify(profiles));
  } catch {}
}
