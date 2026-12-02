// Carga (o actualiza) la colección `roles` en Firestore con el Admin SDK.
// Opcionalmente asigna el rol Administrador a un usuario que ya haya iniciado sesión.
//
// Uso:
//   1. Descarga una clave de cuenta de servicio:
//      Consola de Firebase > Configuración del proyecto > Cuentas de servicio > Generar nueva clave privada.
//      Guárdala FUERA del repositorio (nunca la subas a git).
//   2. PowerShell:
//      $env:GOOGLE_APPLICATION_CREDENTIALS = "C:\ruta\a\clave.json"
//      npm run seed:roles
//      npm run seed:roles -- --admin tu-correo@gmail.com
//
// Con FIRESTORE_EMULATOR_HOST definido, escribe en el emulador en lugar de producción.

import { readFileSync } from 'node:fs';
import { applicationDefault, initializeApp } from 'firebase-admin/app';
import { FieldValue, getFirestore } from 'firebase-admin/firestore';

const roles = JSON.parse(readFileSync(new URL('./roles.json', import.meta.url), 'utf8'));
const firebaserc = JSON.parse(readFileSync(new URL('../.firebaserc', import.meta.url), 'utf8'));
const projectId = process.env.GCLOUD_PROJECT || firebaserc.projects.default;

const emulator = Boolean(process.env.FIRESTORE_EMULATOR_HOST);
initializeApp(emulator ? { projectId } : { credential: applicationDefault(), projectId });
const db = getFirestore();

console.log(`Proyecto: ${projectId}${emulator ? ' (emulador)' : ''}`);

const batch = db.batch();
for (const { id, ...role } of roles) {
  batch.set(db.collection('roles').doc(id), { ...role, updatedAt: FieldValue.serverTimestamp() }, { merge: true });
}
await batch.commit();
console.log(`Roles guardados: ${roles.map(r => r.id).join(', ')}`);

const adminIndex = process.argv.indexOf('--admin');
if (adminIndex !== -1) {
  const email = process.argv[adminIndex + 1];
  if (!email) {
    console.error('Falta el correo después de --admin');
    process.exit(1);
  }
  const users = await db.collection('users').where('email', '==', email).limit(1).get();
  if (users.empty) {
    console.error(`No existe users/ con email ${email}. Inicia sesión una vez en la app y vuelve a intentarlo.`);
    process.exit(1);
  }
  await users.docs[0].ref.update({ roleId: 'administrador' });
  console.log(`${email} ahora es Administrador.`);
}
