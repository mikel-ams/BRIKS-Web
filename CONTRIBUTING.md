# Contribución y flujo Git

1. Actualizar la rama main y comprobar la versión y SHA de base.
2. Crear rama de trabajo. Aplicar exclusivamente el alcance solicitado.
3. Actualizar versión SemVer y CHANGELOG. PATCH para correcciones compatibles, MINOR para nuevas funcionalidades compatibles, MAJOR para cambios incompatibles; usar identificadores de prerelease cuando proceda.
4. Regenerar SW con npm run sw:build y ejecutar npm test y npm run sw:check.
5. Revisar cambios y crear commits atómicos.
6. Generar un parche reproducible:
   `git diff --binary --full-index BASE HEAD > ../BRIKS_BASE-a-DESTINO.diff`
7. En un checkout limpio del SHA base, verificar `git apply --check archivo.diff`; aplicar con `git apply --index archivo.diff`, comprobar y confirmar.
8. Revisar el PR antes de integrar main. No usar force-push ni sobrescribir trabajo ajeno.

Entregar además el ZIP generado por tools/package-release.py. Los parches y ZIP de entrega se guardan fuera del repositorio. No subir resultados privados, credenciales ni partidas. El repositorio público no implica permiso de redistribución del juego; consultar LICENSE.
