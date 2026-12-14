# KES DAO — MVP scaffold · v0.6

Plataforma de participació per a un Espai Jove: wallet integrada, recompenses KES,
assistència QR + validació manual i governança híbrida.

> Estat: scaffold inicial. No desplegar a mainnet ni utilitzar amb dades reals sense
> completar proves, polítiques de seguretat, revisió legal i auditoria dels contractes.

## Stack proposat

- `apps/web`: Next.js + TypeScript (interfície jove i administració).
- `packages/contracts`: Solidity + Foundry + OpenZeppelin.
- `supabase/migrations`: dades privades (usuaris, activitats, assistències i auditoria).
- Ink Sepolia: xarxa de proves EVM.

## Requisits

- Node.js LTS
- pnpm
- Foundry
- Compte Supabase de desenvolupament (opcional per a la primera maqueta)

## Posada en marxa

```bash
pnpm install
pnpm dev
```

La web inclou àrea jove, wallet de demostració, activitats, votacions, insígnies i panell administratiu. La v0.5 afegeix QR personal, QR per activitat i lectura de QR amb càmera quan el navegador ho suporta. Les dades continuen sent locals/de demostració: no hi ha autenticació, backend, Supabase ni blockchain connectats.

## Arquitectura i base de dades — v0.6

La migració `supabase/migrations/0002_phase1_security_and_idempotency.sql` prepara:

- Vinculació de perfils amb Supabase Auth.
- Credencials QR opaces, emmagatzemades com a hash i revocables.
- Check-in de personal amb validació de rol i finestra de l'activitat.
- Restriccions contra assistències i recompenses duplicades.
- Ledger idempotent, auditoria, polítiques RLS inicials i estructura de propostes/vots.

Consulta `docs/ARCHITECTURE.md` i `docs/IMPLEMENTATION-PLAN-v0.6.md` abans de connectar Supabase. Les migracions encara no s'han aplicat ni provat en un projecte real. No utilitzis dades personals reals fins a completar les proves de RLS i la revisió de protecció de dades.

Per preparar un entorn Supabase de desenvolupament:

1. Crea un projecte separat de desenvolupament.
2. Aplica les migracions en ordre: `0001_initial_schema.sql` i `0002_phase1_security_and_idempotency.sql`.
3. Configura les variables locals a partir de `.env.example`.
4. Mantén `SUPABASE_SERVICE_ROLE_KEY` exclusivament al servidor; mai al navegador ni en variables `NEXT_PUBLIC_*`.
5. Executa els casos d'acceptació de `docs/IMPLEMENTATION-PLAN-v0.6.md` abans de connectar la interfície.

## Contractes

```bash
cd packages/contracts
forge install OpenZeppelin/openzeppelin-contracts
forge install OpenZeppelin/openzeppelin-contracts-upgradeable
forge build
forge test
```

Configura les variables a partir de `.env.example`. No desis mai claus privades al repositori.

## Xarxa de proves Ink Sepolia

- Chain ID: `763373`
- RPC: `https://rpc-gel-sepolia.inkonchain.com`
- Explorador: https://explorer-sepolia.inkonchain.com
- Faucet i informació: https://docs.inkonchain.com/tools/faucets

## Decisions funcionals inicials

- Identificació: nom d'usuari + passkey (recomanat); sense correu obligatori.
- Assistència: QR temporal i validació manual d'administració.
- KES: no transferible en el MVP; no comprable ni bescanviable.
- Governança: 1 vot base per membre + fins a 4 vots addicionals segons KES.
- La identitat real i les dades d'assistència no es publiquen a la blockchain.

## Seguretat i privacitat

La creació de wallets incrustades s'ha de fer amb un proveïdor d'account abstraction o una
implementació auditada. No s'ha d'emmagatzemar una clau privada en text pla ni derivar-la
només d'una contrasenya. Cal definir recuperació de compte, protecció de menors, retenció
de dades, control d'accés i registre d'auditoria abans d'un pilot amb participants.

## NFT i Soulbound

Vegeu `docs/NFT-SOULBOUND.md`. El contracte inicial és `packages/contracts/src/KESSoulboundBadges.sol` i requereix proves i revisió abans de qualsevol desplegament.
