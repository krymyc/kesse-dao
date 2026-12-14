# KES DAO v0.6 — Arquitectura

- Añadida migración `0002_phase1_security_and_idempotency.sql`.
- Vinculación opcional de perfil con Supabase Auth y campos de auditoría temporal.
- Añadidos tokens QR personales revocables y tokens QR por actividad; se persisten hashes, no valores legibles.
- Añadidas restricciones e índices para impedir asistencia duplicada y recompensa duplicada por actividad/persona.
- Añadido RPC de check-in de personal con validación de rol, vigencia de token, actividad publicada/ventana horaria, auditoría y ledger pendiente.
- Añadidas tablas iniciales de propuestas y votos con snapshot de peso por propuesta.
- Añadidas políticas RLS de lectura propia/personal autorizado y denegación de escrituras directas sensibles.
- Documentada la decisión pendiente sobre tramos de voto: la tabla del borrador SPEC no se considera aprobada porque el PDF v0.4 los define como orientativos.
- Sin conexión Supabase real, sin ejecución de migraciones, sin relayer ni despliegue blockchain.
