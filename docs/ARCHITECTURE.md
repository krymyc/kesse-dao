# KES DAO — Arquitectura técnica v0.6

## 1. Principios y límites

- KES es una unidad interna de reconocimiento; no tiene precio, compra, venta ni conversión monetaria.
- La identidad, usernames, asistencias y datos de participación permanecen en PostgreSQL/Supabase. No se publican en blockchain.
- La aplicación es una sola web Next.js con área de miembro y área administrativa, protegidas por roles.
- El QR contiene un token opaco aleatorio, nunca un nombre, username, email o ID personal.
- Los cambios de saldo y asistencia son auditables e idempotentes.
- El backend es la autoridad para validar permisos, asistencias y recompensas. El navegador no puede acreditar KES por sí solo.

## 2. Componentes

| Capa | Responsabilidad | Estado |
|---|---|---|
| `apps/web` | Next.js, experiencia catalana, área miembro/admin | Prototipo ejecutable |
| Supabase Auth | Sesión y vínculo `auth.users` ↔ `profiles` | Pendiente de proyecto y configuración |
| PostgreSQL | Perfiles, actividades, asistencias, ledger, auditoría, propuestas y votos | Migración 0001 + fundación 0002 |
| Server/RPC | Check-in autorizado, validación e idempotencia | RPC check-in QR/manual de personal incluida en 0002; emisión/rotación de QR pendiente |
| Relayer/minter | Consumir ledger pendiente y emitir KES | Pendiente; no hay worker conectado |
| Ink Sepolia | Emisión de testnet y pruebas de contratos | Fase posterior; sin despliegue |
| Smart account | Cuenta integrada recuperable/passkey | Decisión de proveedor pendiente |

## 3. Modelo de datos

- `profiles`: perfil privado, rol y vínculo con Supabase Auth.
- `activities`: calendario, recompensa y ventana de asistencia.
- `member_qr_credentials`: hash de token de identidad revocable y con caducidad.
- `activity_qr_credentials`: hash de token QR de actividad con ventana temporal.
- `attendance`: una fila por pareja actividad/miembro (`UNIQUE(activity_id, profile_id)`).
- `reward_ledger`: libro de recompensas; clave idempotente y restricción de una recompensa de asistencia por actividad/miembro.
- `audit_log`: acciones administrativas.
- `proposals` y `proposal_votes`: base de datos de consultas y votaciones; peso guardado como snapshot.

La migración `0002_phase1_security_and_idempotency.sql` añade el vínculo de Auth, credenciales QR, restricciones, índices, RLS inicial y `kes_staff_checkin`. El RPC requiere un perfil staff autenticado y un token personal vigente. Inserta asistencia y recompensa pendiente en una operación transaccional. Un segundo intento devuelve la asistencia existente y `was_duplicate=true`, sin crear otra recompensa.

## 4. Flujo de asistencia y recompensa

1. Un miembro autenticado solicita un QR personal; el servidor genera un token aleatorio, almacena solo su hash y devuelve el valor una sola vez.
2. El personal abre la actividad y escanea el QR personal. El registro manual utiliza un RPC separado, requiere motivo obligatorio y deja auditoría.
3. El servidor valida el rol, el token, su caducidad/revocación, la actividad y su ventana de asistencia.
4. PostgreSQL aplica la unicidad `(activity_id, profile_id)` como última barrera contra duplicados.
5. En la misma transacción se crea una entrada `pending_chain` en `reward_ledger`, con clave idempotente.
6. Un worker futuro enviará la emisión a Ink Sepolia y actualizará el estado con el hash de transacción. Los reintentos usarán la misma clave.
7. Correcciones futuras se harán mediante asientos compensatorios; no se borrará el historial original.

El QR de actividad queda modelado en `activity_qr_credentials`, pero su emisión/validación y el flujo de auto check-in no están implementados aún. No se debe mostrar como función conectada.

## 5. Seguridad y RLS

- Las tablas privadas tienen RLS habilitado desde la migración inicial.
- La migración 0002 limita lecturas a datos propios o personal autorizado.
- No se conceden escrituras directas desde el cliente a asistencias, ledger, auditoría o credenciales QR.
- Las operaciones privilegiadas se realizan en RPC/servidor y validan el rol en backend.
- `service_role` solo en servidor; nunca en variables `NEXT_PUBLIC_*` ni en el navegador.
- Antes de piloto: revisar políticas con datos de prueba, completar alta segura de perfil, MFA/passkey, rate limiting, retención y eliminación, protección de menores y revisión jurídica.

## 6. Gobernanza — decisión pendiente

La propuesta conceptual plantea un voto base por miembro y peso adicional limitado por participación KES. El PDF v0.4 indica que los tramos son orientativos y no definitivos; el borrador `SPEC.md` contiene una tabla de tramos concreta. Hasta que se apruebe explícitamente una regla única:

- no activar cálculo de peso híbrido en producción;
- guardar `voting_mode` por propuesta;
- congelar `weight_snapshot` al abrir/snapshot;
- permitir `one_member_one_vote` como modo seguro inicial;
- impedir cambios de voto después del cierre.

También están pendientes el método de verificación de miembro único, quorum, duración, elegibilidad y tratamiento de abstenciones.

## 7. Wallet y blockchain — fase posterior

No desarrollar criptografía ni custodia propia. Evaluar proveedor de smart accounts compatible con Ink, passkeys, recuperación, patrocinio de gas y portabilidad. El contrato KES actual es un borrador de testnet: requiere dependencias fijadas, compilación, pruebas unitarias/invariantes y revisión de seguridad. No desplegar ni conectar minter hasta completar esas comprobaciones.

## 8. Secuencia de implementación

1. **Fase 1A — Datos y control de acceso:** migraciones, Auth, creación de perfiles y RLS probadas.
2. **Fase 1B — Operación del Espai Jove:** CRUD de actividades, credenciales QR, check-in QR/manual, auditoría y ledger.
3. **Fase 2 — Wallet interna:** saldo derivado del ledger, historial, colección y recompensas.
4. **Fase 3 — Gobernanza:** propuestas, reglas aprobadas, snapshot y votación verificable.
5. **Fase 4 — Ink testnet:** smart account, minter, indexación y Soulbound.
6. **Fase 5 — Integraciones externas:** solo con acuerdo técnico, jurídico y organizativo.

## 9. Estado verificado de esta entrega

- Añadida migración SQL `0002_phase1_security_and_idempotency.sql`.
- Añadida documentación de arquitectura y límites de implementación.
- No se ha conectado un proyecto Supabase, ejecutado migraciones en una base real, compilado contratos ni desplegado blockchain.
- La migración requiere revisión y pruebas en un proyecto Supabase de desarrollo antes de usarla con datos reales.
