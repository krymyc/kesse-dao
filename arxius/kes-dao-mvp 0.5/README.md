# KES DAO — MVP scaffold · v0.5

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
