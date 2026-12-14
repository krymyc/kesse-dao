# KES DAO — Canvis v0.5

## Interfície
- Actualització de la preview principal Next.js mantenint l'arquitectura del projecte existent.
- Navegació d'àrea jove amb una secció d'identitat QR personal.
- Símbol de marca `K` i unitat `KES`; no s'utilitza el símbol monetari `$`.
- Etiquetes d'entorn revisades per no presentar la wallet ni la blockchain com a connectades.

## QR i assistències (prototip local)
- QR personal generat amb un token aleatori, sense incloure dades personals.
- Generació i descàrrega de QR específics per activitat des del panell d'administració.
- Lector QR amb càmera mitjançant `BarcodeDetector` quan el navegador ho suporta.
- Entrada manual del token com a alternativa.
- La lectura del codi no registra automàticament assistències: cal verificació de backend.
- Es manté la validació manual de demostració i s'evita sumar una activitat ja marcada com a completada en la mateixa sessió local.

## Dependències
- Afegit `qrcode` i els tipus `@types/qrcode` per generar codis QR al client.

## Limitacions conegudes
- No hi ha autenticació ni identitat real vinculada al token.
- Els tokens QR no estan signats, no tenen caducitat gestionada pel servidor i no són vàlids per a ús real.
- No hi ha persistència Supabase/backend ni registre d'auditoria.
- No hi ha emissió de KES ni connexió a Ink Sepolia.
- La protecció contra duplicats és només de l'estat local de la demo. Cal implementar unicitat `(activity_id, member_id)` i mint idempotent al backend.
- El lector requereix permisos de càmera i un context segur (HTTPS o localhost), a més de suport del navegador per `BarcodeDetector`.

## Verificació
- No s'ha pogut completar `npm install` en aquest entorn per timeout de xarxa.
- Per tant, el build Next.js i les proves encara no estan verificats.
