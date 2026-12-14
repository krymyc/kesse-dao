# NFT i Soulbound Badges — ampliació del MVP

## Objectiu
Afegir credencials digitals no transferibles que reconeguin fites de participació a KES DAO.
No són instruments d'inversió, no es compren, no es venen i no donen dret a diners o premis
econòmics.

## Dos tipus de reconeixement

1. **Insígnies Soulbound per fites KES:** s'atorguen automàticament quan el membre supera
   determinats llindars de KES guanyats històricament.
2. **Insígnies d'assoliment especial:** reconeixen contribucions concretes (p. ex. voluntariat,
   cocreació d'una activitat o participació en un projecte). L'administració les pot concedir
   amb motiu i traçabilitat.

## Llindars inicials proposats

| Nivell | KES guanyats acumulats | Nom |
|---|---:|---|
| 1 | 100 | KES Explorer |
| 2 | 300 | KES Active |
| 3 | 600 | KES Creator |
| 4 | 1.000 | KES Legend |

Els llindars i noms són configurables. Cada nivell s'emet una sola vegada per wallet.
Són fites acumulades, no saldo actual: gastar, corregir o perdre saldo no retira una insígnia.

## Regles de disseny

- Els Soulbound implementaran ERC-5192 (`locked(tokenId)`) sobre ERC-721.
- Transferències i cremades deshabilitades.
- Una wallet només pot rebre una insígnia de cada nivell.
- Les metadades no inclouran nom real, correu, edat, centre educatiu ni dades d'assistència.
- La interfície mostrarà les insígnies com a reconeixements, no com a actius negociables.
- El contracte no ha de publicar informació que permeti identificar el menor.
- Cal decidir si els NFT especials són visibles públicament o només dins l'aplicació.

## Font de veritat i prevenció de frau

El backend manté un llibre major auditable de KES concedits i correccions. La suma històrica
de recompenses vàlides determina l'elegibilitat. Un servei emissor amb rol limitat verifica
el llindar i crida `mintBadge`. El contracte impedeix duplicar el mateix nivell a la mateixa
wallet.

Abans de producció, cal decidir si el còmput històric també es manté on-chain (p. ex. un
`lifetimeEarned` al token) o si l'emissor autoritzat certifica l'elegibilitat des del ledger.
Per al MVP de testnet, es pot començar amb el ledger privat + emissor autoritzat, amb
auditoria i idempotència.

## Relació amb la governança

Recomanació: els NFT no afegeixen vots. El pes de vot es calcula només segons les regles KES
híbrides i la pertinença verificada. Això evita que els reconeixements multipliquin el poder
polític i manté els NFT com a credencials simbòliques.

## Contracte inclòs

`packages/contracts/src/KESSoulboundBadges.sol` és un primer esborrany basat en OpenZeppelin
ERC-721 i ERC-5192. No està auditat ni provat. Afegir proves per:
- només `BADGE_MINTER_ROLE` pot emetre;
- només tiers 1–4;
- no es pot emetre el mateix tier dues vegades a una wallet;
- `locked(tokenId)` retorna true;
- no es pot transferir ni cremar;
- el tokenId no existeix abans de l'emissió;
- l'administració i el canvi de URI són controlats.
