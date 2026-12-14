# KES DAO — Especificació funcional MVP

## 1. Objectiu
Reconèixer la participació dels joves en les activitats de l'Espai Jove mitjançant KES,
i permetre que els membres participin en decisions col·lectives.

## 2. Perfils i permisos
- Membre: consulta wallet, activitats, historial, propostes i votacions.
- Moderador: valida assistències i revisa incidències.
- Administrador: gestiona activitats, recompenses, membres i votacions.
- Sistema: processa esdeveniments i sincronitza dades amb la blockchain.

## 3. Identitat i wallet
- Identificador visible: username únic.
- Autenticació recomanada: passkey/WebAuthn associada al compte; no contrasenya utilitzada
  directament com a clau privada.
- Wallet: smart account incrustada mitjançant proveïdor ERC-4337 compatible amb Ink Sepolia.
- Recuperació: procés assistit i auditable; mai revelar ni custodiar claus en text pla.
- La wallet és una adreça pseudònima. Les dades personals romanen fora de cadena.

## 4. Assistència i recompenses
- QR d'un sol ús o de curta durada per activitat.
- Registre manual per personal autoritzat.
- Restricció única per activitat + membre.
- Una assistència validada crea una entrada al ledger de recompenses.
- El servei de relayer/minter envia la transacció de mint i guarda el hash.
- Reintents idempotents: no emetre dues vegades la mateixa recompensa.
- Totes les correccions creen un registre compensatori; no esborren l'historial.

## 5. KES
- ERC-20 amb 18 decimals per compatibilitat tècnica.
- Mint només per rol autoritzat.
- Transferències entre membres deshabilitades en MVP.
- Sense compra, venda, conversió ni promesa de valor monetari.
- Possibilitat futura de transferència: decisió separada, no activar-la automàticament.
- Les recompenses i el saldo visible s'han de presentar com a punts de participació.

## 6. Governança híbrida
- Cada membre verificat: 1 vot base.
- Pes addicional per saldo KES al snapshot de la proposta:
  - 0–99 KES: 1 vot total
  - 100–299 KES: 2 vots totals
  - 300–599 KES: 3 vots totals
  - 600–999 KES: 4 vots totals
  - 1.000+ KES: 5 vots totals
- Una adreça verificada per membre.
- El registre de membres i el pes de vot s'han de congelar a l'instant de snapshot.
- Determinades votacions poden configurar-se com a estrictament 1 persona = 1 vot.
- No s'ha de permetre que un administrador canviï el resultat d'una votació en curs.

## 7. QR
- El QR no conté dades personals; conté un token aleatori signat o d'un sol ús.
- Caducitat curta i vinculació a una activitat.
- El backend valida autenticitat, finestra temporal i duplicats.
- L'administrador pot registrar assistència manual amb motiu obligatori.

## 8. Fora de l'abast del MVP
- Mainnet, diners reals o actius amb valor.
- Transferències entre usuaris.
- Marketplace, staking, yield o conversió de KES.
- Delegació de vots.
- Aplicacions natives i notificacions push.
- Automatització de totes les decisions de governança.

## 9. Criteris d'acceptació
- Un membre pot entrar amb username i passkey i veure la seva wallet.
- Un administrador pot crear una activitat i definir KES.
- Un membre pot registrar-se via QR.
- Un moderador pot validar manualment o per QR.
- Una mateixa persona no rep dues recompenses per la mateixa activitat.
- El saldo i historial coincideixen amb les emissions confirmades.
- Un membre pot votar una sola vegada per proposta.
- El pes de vot respecta el snapshot i el límit de 5.
- Les dades personals no apareixen en esdeveniments públics de blockchain.
