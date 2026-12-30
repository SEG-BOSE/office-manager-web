import { readFileSync, writeFileSync } from 'node:fs';

const path = 'android/app/src/main/AndroidManifest.xml';
let manifest = readFileSync(path, 'utf8');
// Capacitor's WebChromeClient requests these runtime permissions for the
// existing navigator.geolocation calls. Do not add background location.
const permissions = [
  'android.permission.INTERNET',
  'android.permission.ACCESS_COARSE_LOCATION',
  'android.permission.ACCESS_FINE_LOCATION',
];
if (!manifest.includes('</manifest>')) throw new Error('Unexpected Android manifest format');
for (const permission of permissions) {
  if (!manifest.includes(`android:name="${permission}"`)) {
    manifest = manifest.replace('</manifest>', `    <uses-permission android:name="${permission}" />\n</manifest>`);
  }
}
writeFileSync(path, manifest);
console.log('Android internet and foreground location declarations are ready.');
