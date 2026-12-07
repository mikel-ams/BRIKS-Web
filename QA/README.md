# Control de calidad

Los archivos de este directorio y `tests/`, `tools/`, `results/`, `package.json` y `REFACTOR_STATUS.md` se mantienen fuera de la distribución desplegable. Para reproducir las pruebas desde un ZIP de producción, extraer el ZIP de QA sobre una **copia local** de `briks/`. No subir las herramientas de QA al servidor. Ejecutar `npm test` y `npm run sw:check` con Node.js 22 y Python 3. Las pruebas de navegador requieren Playwright y Chromium; consultar el informe de la versión. Los resultados guardados son evidencia histórica, no certificación de una ejecución nueva.
