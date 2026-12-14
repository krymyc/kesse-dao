# KES DAO v0.6 — Plan de implementación

## Entrega actual
- Fundamentos SQL de Auth, roles, QR revocable, check-in staff, asistencia única, ledger idempotente, auditoría, propuestas/votos y RLS inicial.
- Arquitectura actualizada con límites explícitos entre prototipo, backend pendiente y blockchain futura.

## Próximas tareas (orden obligatorio)
1. Crear proyecto Supabase de desarrollo y configurar secretos solo en entorno local/servidor.
2. Aplicar migraciones 0001 y 0002 en una base vacía.
3. Probar RLS con tres identidades: miembro, moderador y administrador; verificar que miembro A no lee datos de B.
4. Implementar alta controlada `auth.users` → `profiles`; nunca permitir que el cliente se autoasigne `admin` o `moderator`.
5. Implementar generación/rotación de QR personal y QR de actividad en servidor; almacenar hashes, devolver el token solo al emitirlo y aplicar rate limiting.
6. Implementar pantalla administrativa de check-in conectada a los RPC QR/manual; comprobar duplicado, token caducado, token revocado, actividad cerrada y miembro inactivo.
7. Implementar ledger UI y worker de emisión en testnet solo tras aprobar pruebas e idempotencia.
8. Definir formalmente la ponderación híbrida y las reglas de gobernanza antes de activar votos ponderados.

## Criterios de aceptación mínimos
- Un miembro no puede crear o elevar su propio rol.
- Un miembro solo puede consultar su perfil, asistencia, QR y ledger.
- Un miembro no puede invocar check-in staff.
- Un token QR expirado/revocado no registra asistencia.
- Dos check-ins simultáneos de la misma persona/actividad producen una asistencia y una recompensa como máximo.
- Un miembro inactivo no puede recibir check-in.
- La auditoría identifica actor, acción, actividad y perfil afectado sin guardar el token QR.
- Ningún secreto Supabase privilegiado aparece en el bundle cliente.

## No incluido / no afirmar como terminado
Autenticación real, políticas RLS probadas, generación QR segura, CRUD conectado, relayer, smart accounts, emisión on-chain, NFT on-chain y votación híbrida operativa.
