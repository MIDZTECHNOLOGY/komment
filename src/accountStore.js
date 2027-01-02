import { File, Paths } from 'expo-file-system';
import { Platform } from 'react-native';

const accountFile = () => new File(Paths.document, 'komment-account.json');
const ageEligibilityFile = () => new File(Paths.document, 'komment-age-eligibility.json');
const AGE_ELIGIBILITY_KEY = 'komment-age-eligibility';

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

// Pilot-only local age screen. Store only the eligibility outcome, never the birth date.
export function loadAgeEligibility() {
  try {
    if (Platform.OS === 'web') {
      const saved = JSON.parse(globalThis.localStorage?.getItem(AGE_ELIGIBILITY_KEY) || 'null');
      return saved?.status === 'eligible' || saved?.status === 'blocked' ? saved.status : null;
    }
    const file = ageEligibilityFile();
    if (!file.exists) return null;
    const saved = JSON.parse(file.textSync());
    return saved.status === 'eligible' || saved.status === 'blocked' ? saved.status : null;
  } catch { return null; }
}

export function saveAgeEligibility(status) {
  if (status !== 'eligible' && status !== 'blocked') return false;
  try {
    if (Platform.OS === 'web') {
      if (!globalThis.localStorage) return false;
      globalThis.localStorage.setItem(AGE_ELIGIBILITY_KEY, JSON.stringify({ status, updatedAt: Date.now() }));
      return true;
    }
    const file = ageEligibilityFile();
    if (!file.exists) file.create();
    file.write(JSON.stringify({ status, updatedAt: Date.now() }));
    return true;
  } catch { return false; }
}

export function clearAgeEligibility() {
  try {
    if (Platform.OS === 'web') {
      if (!globalThis.localStorage) return false;
      globalThis.localStorage.removeItem(AGE_ELIGIBILITY_KEY);
      return true;
    }
    const file = ageEligibilityFile();
    if (file.exists) file.delete();
    return true;
  } catch { return false; }
}
