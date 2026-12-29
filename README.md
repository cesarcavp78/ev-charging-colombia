# EV CHARGING COLOMBIA — frontend inicial

## Ejecutar
Requiere Node.js 20 o superior.
1. Descomprime el ZIP.
2. Abre una terminal en esta carpeta.
3. Ejecuta `npm install`.
4. Ejecuta `npm run dev` y abre la URL local que indique Vite.

## Publicar en Vercel
Sube la carpeta a GitHub y conecta el repositorio en Vercel. Configura:
- Build command: `npm run build`
- Output directory: `dist`

## Datos y sincronización
La app consulta el endpoint de Google Apps Script por JSONP y refresca cada 60 segundos. Normaliza equivalencias como Boyaca/Boyacá, Bogota/Bogotá D.C. y Atlantico/Atlántico.

## Logo
`Logo_URL` debe ser una URL HTTPS pública. El texto `Logo TERPEL.png` no permite cargar el archivo en la web; mientras no haya URL, se muestra un monograma del operador.
