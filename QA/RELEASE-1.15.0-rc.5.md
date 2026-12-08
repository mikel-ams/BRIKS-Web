# BRIKS 1.15.0-rc.5 — Estabilización

Base de trabajo: ZIP rc.4. Conserva la animación de puntos y el feedback de vidas de rc.3/rc.4. Sin cambios intencionales de balance.

## Cambios
- BRK-001: la restauración de copia genera una nueva generación de guardado y revierte datos si falla la escritura del marcador. Las pestañas obsoletas rechazan escrituras y recargan al recibir el evento de almacenamiento.
- BRK-002: el registro oficial permite recuperar la racha, histórico y trofeos de manera idempotente al repetir el guardado, al iniciar o antes de reservar un nuevo reto. Una escritura parcial no sustituye el registro oficial anterior. Si ni siquiera se puede guardar el resultado oficial, se conserva en memoria durante la sesión.
- BRK-003: el foco del mando/teclado se limita al modal activo; Atrás cancela el restablecimiento y no actúa sobre el modal de ajustes subyacente.
- BRK-004: diagnóstico común de errores, aviso visible, reintento inmediato y reintento de ajustes y guardados monotónicos de campaña en el siguiente ciclo de guardado. No se encolan escrituras antiguas de contadores de modos.
- BRK-005: metadatos de los siete modos.
- BRK-006: se recuperan las herramientas y pruebas del ZIP interno de QA (ya estaban presentes en el repositorio rc.2).
- BRK-007: un vector de velocidad nulo/no finito se normaliza al lanzar la bola; se preserva el paso fijo y la caracterización histórica.

## Evidencia
- 120 pruebas Node (112 originales y 8 nuevas), sin fallos; 148 escenarios de caracterización conservan las reglas anteriores.
- Chromium con recursos interceptados, almacenamiento simulado, Canvas y mando simulado: scripts de HUD rc.4, Boss Rush rc.2, Fantasma/diario beta.2, Campaña/Marathon/Infinito legacy, controles rc.5; todos sin errores. Contrarreloj cubierto por pruebas Node y simulación de motor.
- Regeneración del SW mediante herramienta original; 267 hashes y pruebas de caché verificadas. No se ha certificado una instalación PWA real: el acceso directo al servidor local está bloqueado por el entorno.
- Pendiente: dispositivos reales, WebGL físico y medición prolongada de FPS/memoria; instalación y actualización HTTPS/offline reales, concurrencia real entre pestañas, recorrido completo manual de los siete modos. No declarar estable ni desplegar automáticamente.
