#!/usr/bin/env node
/*
 * Egyszeri tisztító script: a family_members dokumentumokból eltávolítja a régi,
 * titkosítatlan "password" mezőt. Alapértelmezésben DRY-RUN módban fut,
 * semmit sem módosít. Éles törléshez add meg az --apply kapcsolót.
 *
 * Használat:
 *   npm install firebase-admin
 *   set GOOGLE_APPLICATION_CREDENTIALS=C:\path\to\service-account.json   (Windows PowerShell: $env:GOOGLE_APPLICATION_CREDENTIALS="...")
 *   node scripts/cleanup-family-member-passwords.js            (dry-run)
 *   node scripts/cleanup-family-member-passwords.js --apply    (tényleges törlés)
 *
 * Opcionális: --key <path> a service account JSON elérési útjához.
 */

const fs = require('fs');
const admin = require('firebase-admin');

const PROJECT_ID = 'uj-app-94a78';
const DATABASE_ID = 'uj-app';

const args = process.argv.slice(2);
const apply = args.includes('--apply');
const keyIndex = args.indexOf('--key');
const keyPath = keyIndex !== -1 ? args[keyIndex + 1] : process.env.GOOGLE_APPLICATION_CREDENTIALS;

if (!keyPath) {
  console.error('Hiányzó service account kulcs. Állítsd be a GOOGLE_APPLICATION_CREDENTIALS környezeti változót, vagy add meg a --key <path> paramétert.');
  process.exit(1);
}
if (!fs.existsSync(keyPath)) {
  console.error(`A service account kulcs nem található: ${keyPath}`);
  process.exit(1);
}

admin.initializeApp({
  credential: admin.credential.cert(require(require('path').resolve(keyPath))),
  projectId: PROJECT_ID
});

const db = admin.firestore(admin.app(), DATABASE_ID);

async function main() {
  console.log(`Project: ${PROJECT_ID}, Firestore database: ${DATABASE_ID}`);
  console.log(`Mód: ${apply ? 'APPLY (tényleges törlés)' : 'DRY-RUN (csak listázás)'}`);

  const snapshot = await db.collection('family_members').get();
  const candidates = snapshot.docs.filter((docSnap) => docSnap.get('password') !== undefined);

  console.log(`Összes family_members dokumentum: ${snapshot.size}`);
  console.log(`Régi "password" mezővel rendelkező dokumentum: ${candidates.length}`);

  for (const docSnap of candidates) {
    console.log(` - ${docSnap.id}${docSnap.get('name') ? ` (${docSnap.get('name')})` : ''}`);
  }

  if (!apply || candidates.length === 0) {
    if (!apply) console.log('\nDRY-RUN kész, nem történt módosítás. Futtasd --apply kapcsolóval a törléshez.');
    return;
  }

  const BATCH_SIZE = 500;
  for (let i = 0; i < candidates.length; i += BATCH_SIZE) {
    const batch = db.batch();
    for (const docSnap of candidates.slice(i, i + BATCH_SIZE)) {
      batch.update(docSnap.ref, { password: admin.firestore.FieldValue.delete() });
    }
    await batch.commit();
    console.log(`Törölve: ${Math.min(i + BATCH_SIZE, candidates.length)}/${candidates.length}`);
  }

  console.log('\nKész: minden régi "password" mező törölve.');
}

main().catch((err) => {
  console.error('Hiba a tisztítás során:', err);
  process.exit(1);
});
