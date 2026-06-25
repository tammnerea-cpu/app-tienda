# RIE — Control de Pagos

Webapp para gestionar clientes y pagos de un emprendimiento de venta de ropa.

## Funcionalidades

- **Resumen**: deuda total, cobrado del mes, ventas del mes, clientes que más deben.
- **Clientes**: alta, edición y baja de clientes (con etiqueta visual de saldo, estilo "tag de ropa").
- **Deudores**: listado de clientes con saldo pendiente, ordenado de mayor a menor deuda.
- **Registrar pago**: cargar una venta (genera deuda) o un abono (la reduce).
- **Historial**: todos los movimientos, filtrables por tipo, con opción de eliminar.

Los datos se guardan en el `localStorage` del navegador (no requiere backend ni base de datos). Esto significa que los datos viven en el dispositivo/navegador donde se usa la app — si necesitás compartir los datos entre varios dispositivos o usuarios, en el futuro se puede conectar a una base de datos (por ejemplo Supabase o Firebase).

## Cómo correrlo en tu computadora

```bash
npm install
npm run dev
```

Abrí el link que te muestra la terminal (normalmente `http://localhost:5173`).

## Cómo subirlo a GitHub

```bash
git init
git add .
git commit -m "RIE: control de pagos inicial"
git branch -M main
git remote add origin https://github.com/TU-USUARIO/TU-REPO.git
git push -u origin main
```

## Cómo desplegarlo en Vercel

1. Entrá a [vercel.com](https://vercel.com) e iniciá sesión con tu cuenta de GitHub.
2. Click en **"Add New... → Project"**.
3. Elegí el repositorio que acabás de subir.
4. Vercel detecta automáticamente que es un proyecto **Vite** (build command: `vite build`, output: `dist`). No necesitás cambiar nada.
5. Click en **Deploy**. En 1-2 minutos tenés tu link público.

Cada vez que hagas `git push` a la rama `main`, Vercel vuelve a desplegar automáticamente.

## Estructura

```
src/
  App.jsx       → todas las pantallas y lógica
  utils.js      → guardado de datos, formato de moneda y fechas
  icons.jsx     → íconos SVG
  index.css     → estilos e identidad visual (negro / blanco / rojo)
```
