# Arquitectura tècnica

## Monorepo

- `apps/web`: Next.js, interfície pública i panell d'administració.
- `packages/contracts`: KESToken i KESGovernor.
- `supabase/migrations`: base de dades privada.
- `docs`: especificació i decisions.

## Flux de recompensa

1. Admin crea activitat i fixa recompensa.
2. Backend genera QR temporal o el personal introdueix assistència.
3. Backend valida activitat, membre, signatura/secret i duplicat.
4. S'insereix assistència validada i una ordre de recompensa idempotent.
5. Relayer autoritzat crida `KESToken.mint(wallet, amount)`.
6. Indexador confirma transacció i actualitza estat a `confirmed`.
7. UI mostra saldo i historial.

## Wallet incrustada

No construir criptografia ni custòdia des de zero. Avaluar Alchemy Account Kit, Safe SDK
i ZeroDev perquè Ink documenta suport per Ink Sepolia. Comparar:
- username + passkey;
- recuperació de compte;
- patrocinament de gas;
- exportació i portabilitat de compte;
- tractament de dades i condicions per a menors;
- cost i dependència del proveïdor.

## Decisions pendents abans d'implementar
- Proveïdor de smart accounts i bundler/paymaster.
- Política de recuperació de comptes.
- Qui valida membres únics i com es resolen comptes duplicats.
- Durada de votacions, quorum i llindar de proposta.
- Snapshot de membres i KES.
- RLS policies i model d'accés Supabase.
- Política de conservació i eliminació de dades.
