# ANTONIO – Lomos & Costillas (Carta Digital PWA)

Aplicación web progresiva (PWA) mobile-first para **ANTONIO – Lomos & Costillas** (Jr. Libertad #740, El Tambo, Huancayo, Perú), diseñada con la estética original de la carta impresa y lista para instalar en Android e iOS y funcionar 100 % sin conexión.

---

## 1. Cómo ejecutar en desarrollo y producción

```bash
# Instalar dependencias
npm install

# Iniciar servidor de desarrollo
npm run dev

# Compilar para producción (genera /dist con Service Worker y manifest)
npm run build

# Previsualizar build de producción
npm run preview
```

---

## 2. Cómo personalizar datos, fotos, logo, WhatsApp y PIN

1. **Logo principal**: reemplaza `/public/brand/logo.svg` por tu archivo SVG oficial (manteniendo proporciones horizontales). Si cambias el ícono de app, ejecuta `node scripts/generate-icons.mjs` o reemplaza los archivos en `/public/icons/`.
2. **Fotos de platos**:
   - Desde la interfaz web: entra a `/admin` (o pestaña **Info → Administración del local**), ingresa el PIN (por defecto `2026`), edita cualquier plato y sube tu foto (se comprime automáticamente a WebP).
   - Desde código: coloca tus archivos `.webp` en `/public/dishes/` y actualiza el campo `image` en `src/data/menu.data.ts`.
3. **Número de WhatsApp, horarios, delivery y PIN**:
   - Editables al instante en `/admin → Local / Respaldo`.
   - O editando `DEFAULT_SETTINGS` en `src/data/menu.data.ts`.
4. **Migración futura a Supabase**:
   - Toda la lectura/escritura está encapsulada en `src/services/menuService.ts`. Solo reemplaza los métodos de `menuService` por consultas a las tablas `categories`, `products`, `option_groups`, `options`, `settings` y `orders`.

---

## 3. Cómo generar códigos QR por mesa

1. Abre `/admin` con tu PIN (`2026` por defecto).
2. Ve a la pestaña **Códigos QR**.
3. Ingresa el número de mesa (ej. `5`) o elige **QR Carta General**.
4. Descarga el QR en **PNG** o **SVG**, o presiona **Hoja A4** para imprimir el cartel con branding *"ESCANÉAME PE · MESA 5"*.
5. Al escanear `https://tu-dominio.vercel.app/?mesa=5`, la app prellena y bloquea automáticamente la **Mesa 5** en el checkout.

---

## 4. Cómo probar la instalación PWA

### Android (Chrome)
1. Abre la URL desplegada en **HTTPS** (Vercel o preview).
2. Navega o interactúa con 2 elementos (o espera 20 segundos): aparecerá el banner **"Instala la carta de Antonio"**.
3. Toca **Instalar** (o usa el menú de Chrome `⋮ → Instalar aplicación`).
4. Activa el **Modo Avión** y abre la app desde tu pantalla de inicio: la carta completa y tus favoritos cargarán offline.

### iOS (Safari en iPhone / iPad)
1. Abre la URL en **Safari** (en iOS otros navegadores no soportan instalación en pantalla de inicio).
2. En el banner inferior o en la pestaña **Info**, toca **Cómo instalar en iPhone / iPad**.
3. Sigue la guía: toca **Compartir** (`↑`) → **Añadir a pantalla de inicio**.

---

## 5. Checklist Lighthouse PWA & Vercel

- `vercel.json` incluido con rewrites SPA y cabeceras `Cache-Control: no-cache` para `/sw.js`.
- `manifest.webmanifest` generado automáticamente con `id`, `start_url: "/?source=pwa"`, `display: "standalone"`, íconos `48..512px` + `maskable`, `apple-touch-icon.png` `180x180`, `shortcuts` y `screenshots`.
- Service Worker Workbox (`registerType: "prompt"`) con precache completo de HTML/JS/CSS/íconos/platos, `CacheFirst` para imágenes y fuentes, `StaleWhileRevalidate` para datos de carta y página de respaldo `/offline.html`.
- SEO con OpenGraph, Twitter Cards y JSON-LD `Schema.org/Restaurant` + `Menu`.
