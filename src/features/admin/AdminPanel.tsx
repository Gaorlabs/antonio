/**
 * Panel de Administración ligero protegido por PIN (/admin):
 * - Activar / desactivar platos ("Agotado") al instante
 * - Editar nombre, precio, descripción, etiquetas y subir foto optimizada por plato
 * - Reordenar platos y categorías (drag & drop + botones táctiles) y crear/eliminar
 * - Configurar WhatsApp, horarios, delivery, mensaje de bienvenida, aviso temporal y PIN
 * - Exportar / Importar respaldo JSON y Generador de QR por mesa
 */
import React, {useRef, useState} from 'react';
import {
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  Check,
  Download,
  Edit3,
  GripVertical,
  Lock,
  Plus,
  RotateCcw,
  Save,
  Trash2,
  Upload,
} from 'lucide-react';
import {menuService} from '../../services/menuService';
import {useAppStore} from '../../store/useAppStore';
import type {Category, Product, ProductTag} from '../../types/menu';
import {formatPrice} from '../../utils/format';
import {QRGeneratorSection} from './QRGeneratorSection';

type AdminTab = 'platos' | 'categorias' | 'ajustes' | 'qr';

const ALL_TAGS: ProductTag[] = [
  'La más pedida',
  'Especialidad de la casa',
  'Para compartir',
  'Picante',
  'Nuevo',
];

/** Comprime imagen subida a DataURL WebP/JPEG ligera para no saturar localStorage */
async function compressImageFile(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('No se pudo leer la imagen.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Formato de imagen inválido.'));
      img.onload = () => {
        const maxDim = 640;
        const ratio = Math.min(1, maxDim / Math.max(img.width, img.height));
        const w = Math.max(1, Math.round(img.width * ratio));
        const h = Math.max(1, Math.round(img.height * ratio));
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(String(reader.result));
          return;
        }
        ctx.drawImage(img, 0, 0, w, h);
        const webp = canvas.toDataURL('image/webp', 0.8);
        resolve(webp.startsWith('data:image/webp') ? webp : canvas.toDataURL('image/jpeg', 0.82));
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

export const AdminPanel: React.FC<{onExit: () => void}> = ({onExit}) => {
  const categories = useAppStore((s) => s.categories);
  const products = useAppStore((s) => s.products);
  const settings = useAppStore((s) => s.settings);

  const setCategories = useAppStore((s) => s.setCategories);
  const setProducts = useAppStore((s) => s.setProducts);
  const setSettings = useAppStore((s) => s.setSettings);
  const resetMenuToDefault = useAppStore((s) => s.resetMenuToDefault);

  const [unlocked, setUnlocked] = useState(false);
  const [pinInput, setPinInput] = useState('');
  const [pinError, setPinError] = useState('');

  const [activeTab, setActiveTab] = useState<AdminTab>('platos');
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [editingCategory, setEditingCategory] = useState<Category | null>(null);
  const [settingsDraft, setSettingsDraft] = useState(settings);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [dragProductId, setDragProductId] = useState<string | null>(null);
  const [dragCategoryId, setDragCategoryId] = useState<string | null>(null);

  const importInputRef = useRef<HTMLInputElement | null>(null);

  const notify = (msg: string) => {
    setStatusMessage(msg);
    window.setTimeout(() => setStatusMessage(null), 3000);
  };

  const handleUnlock = (e: React.FormEvent) => {
    e.preventDefault();
    if (pinInput.trim() === settings.adminPin) {
      setUnlocked(true);
      setSettingsDraft(settings);
      setPinError('');
    } else {
      setPinError('PIN incorrecto. Verifica tu clave de administrador.');
    }
  };

  const handleToggleAvailable = async (productId: string) => {
    const next = products.map((p) =>
      p.id === productId ? {...p, available: !p.available} : p
    );
    await setProducts(next);
  };

  const moveProduct = async (productId: string, dir: -1 | 1) => {
    const idx = products.findIndex((p) => p.id === productId);
    const targetIdx = idx + dir;
    if (idx < 0 || targetIdx < 0 || targetIdx >= products.length) return;
    const copy = [...products];
    const [moved] = copy.splice(idx, 1);
    copy.splice(targetIdx, 0, moved);
    await setProducts(copy.map((p, i) => ({...p, order: i + 1})));
  };

  const handleDropProduct = async (targetId: string) => {
    if (!dragProductId || dragProductId === targetId) return;
    const fromIdx = products.findIndex((p) => p.id === dragProductId);
    const toIdx = products.findIndex((p) => p.id === targetId);
    if (fromIdx < 0 || toIdx < 0) return;
    const copy = [...products];
    const [moved] = copy.splice(fromIdx, 1);
    copy.splice(toIdx, 0, moved);
    setDragProductId(null);
    await setProducts(copy.map((p, i) => ({...p, order: i + 1})));
  };

  const handleSaveProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingProduct) return;
    const exists = products.some((p) => p.id === editingProduct.id);
    const next = exists
      ? products.map((p) => (p.id === editingProduct.id ? editingProduct : p))
      : [...products, {...editingProduct, order: products.length + 1}];
    await setProducts(next);
    setEditingProduct(null);
    notify('Plato guardado correctamente.');
  };

  const handleDeleteProduct = async (id: string) => {
    await setProducts(products.filter((p) => p.id !== id));
    notify('Plato eliminado.');
  };

  const moveCategory = async (catId: string, dir: -1 | 1) => {
    const idx = categories.findIndex((c) => c.id === catId);
    const targetIdx = idx + dir;
    if (idx < 0 || targetIdx < 0 || targetIdx >= categories.length) return;
    const copy = [...categories];
    const [moved] = copy.splice(idx, 1);
    copy.splice(targetIdx, 0, moved);
    await setCategories(copy.map((c, i) => ({...c, order: i + 1})));
  };

  const handleDropCategory = async (targetId: string) => {
    if (!dragCategoryId || dragCategoryId === targetId) return;
    const fromIdx = categories.findIndex((c) => c.id === dragCategoryId);
    const toIdx = categories.findIndex((c) => c.id === targetId);
    if (fromIdx < 0 || toIdx < 0) return;
    const copy = [...categories];
    const [moved] = copy.splice(fromIdx, 1);
    copy.splice(toIdx, 0, moved);
    setDragCategoryId(null);
    await setCategories(copy.map((c, i) => ({...c, order: i + 1})));
  };

  const handleSaveCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingCategory) return;
    const exists = categories.some((c) => c.id === editingCategory.id);
    const next = exists
      ? categories.map((c) => (c.id === editingCategory.id ? editingCategory : c))
      : [...categories, {...editingCategory, order: categories.length + 1}];
    await setCategories(next);
    setEditingCategory(null);
    notify('Categoría guardada.');
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    await setSettings(settingsDraft);
    notify('Configuración actualizada.');
  };

  const handleExportBackup = () => {
    const json = menuService.exportJson({
      categories,
      products,
      settings,
      version: 1,
    });
    const blob = new Blob([json], {type: 'application/json;charset=utf-8'});
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `respaldo-carta-antonio-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    notify('Respaldo JSON descargado.');
  };

  const handleImportBackup = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const imported = await menuService.importJson(text);
      await setCategories(imported.categories);
      await setProducts(imported.products);
      await setSettings(imported.settings);
      setSettingsDraft(imported.settings);
      notify('Carta restaurada desde el JSON.');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Error al importar JSON.');
    }
  };

  // Pantalla de bloqueo PIN
  if (!unlocked) {
    return (
      <div className="min-h-dvh bg-[#2A2B22] text-[#D9DAD0] flex flex-col justify-center px-6 max-w-[480px] mx-auto">
        <button
          type="button"
          onClick={onExit}
          className="self-start mb-6 min-h-[44px] inline-flex items-center gap-2 text-sm text-[#ABADA9] hover:text-white cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Volver a la carta</span>
        </button>

        <div className="rounded-3xl bg-[#34362B] p-6 border border-white/10 shadow-2xl">
          <div className="w-12 h-12 rounded-2xl bg-[#4FA33A]/20 text-[#86EFAC] flex items-center justify-center mb-4">
            <Lock className="w-6 h-6" />
          </div>
          <h1 className="font-display text-3xl text-white">Panel Antonio</h1>
          <p className="text-sm text-[#ABADA9] mt-1">
            Ingresa el PIN de administración para editar precios, stock o generar QR.
          </p>

          <form onSubmit={handleUnlock} className="mt-5 space-y-3">
            <input
              type="password"
              inputMode="numeric"
              value={pinInput}
              onChange={(e) => setPinInput(e.target.value)}
              placeholder="PIN (por defecto: 2026)"
              className="w-full min-h-[48px] px-4 rounded-xl bg-[#2A2B22] border border-white/15 text-white text-center text-lg tracking-widest"
              autoFocus
            />
            {pinError && <p className="text-xs text-[#FCA5A5]">{pinError}</p>}
            <button
              type="submit"
              className="w-full min-h-[48px] rounded-xl bg-[#4FA33A] text-white font-bold text-sm cursor-pointer"
            >
              Ingresar
            </button>
          </form>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-dvh paper-texture text-[#1F1F1B] dark:text-[#D9DAD0] max-w-[480px] mx-auto pb-16">
      {/* Cabecera Admin */}
      <header className="sticky top-0 z-30 bg-[#2A2B22] text-[#D9DAD0] px-4 py-3 flex items-center justify-between gap-2 shadow print:hidden">
        <button
          type="button"
          onClick={onExit}
          className="min-h-[40px] px-2.5 rounded-xl hover:bg-white/10 inline-flex items-center gap-1.5 text-sm font-semibold cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Carta</span>
        </button>
        <h1 className="font-display text-xl tracking-wide">Admin Antonio</h1>
        <button
          type="button"
          onClick={() => setUnlocked(false)}
          className="min-h-[40px] px-2.5 rounded-xl bg-white/10 text-xs font-semibold cursor-pointer"
        >
          Bloquear
        </button>
      </header>

      {statusMessage && (
        <div className="mx-4 mt-3 p-3 rounded-xl bg-[#4FA33A] text-white text-xs font-bold flex items-center gap-2 shadow print:hidden">
          <Check className="w-4 h-4 shrink-0" />
          <span>{statusMessage}</span>
        </div>
      )}

      {/* Pestañas Admin */}
      <div className="px-4 pt-3 flex gap-1.5 overflow-x-auto no-scrollbar print:hidden">
        {(
          [
            {id: 'platos', label: 'Platos'},
            {id: 'categorias', label: 'Categorías'},
            {id: 'ajustes', label: 'Local / Respaldo'},
            {id: 'qr', label: 'Códigos QR'},
          ] as Array<{id: AdminTab; label: string}>
        ).map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setActiveTab(t.id)}
            className={`min-h-[40px] px-3.5 rounded-xl text-xs font-bold whitespace-nowrap cursor-pointer ${
              activeTab === t.id
                ? 'bg-[#2A2B22] text-white dark:bg-[#4FA33A]'
                : 'bg-[#F2F2EC] dark:bg-[#34362B] border border-[#1F1F1B]/10'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      <div className="p-4">
        {/* TAB PLATOS */}
        {activeTab === 'platos' && (
          <div className="space-y-3">
            <button
              type="button"
              onClick={() =>
                setEditingProduct({
                  id: `plato-${Date.now()}`,
                  categoryId: categories[0]?.id || 'pa-empezar',
                  name: '',
                  tagline: '',
                  description: '',
                  price: 25,
                  image: '/photos/lomo-saltado.jpg',
                  tags: [],
                  protein: [],
                  available: true,
                  popular: false,
                  order: products.length + 1,
                  optionGroups: [],
                })
              }
              className="w-full min-h-[46px] rounded-xl bg-[#4FA33A] text-white font-bold text-sm flex items-center justify-center gap-2 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Nuevo plato</span>
            </button>

            {products.map((p, idx) => (
              <div
                key={p.id}
                draggable
                onDragStart={() => setDragProductId(p.id)}
                onDragOver={(e) => e.preventDefault()}
                onDrop={() => void handleDropProduct(p.id)}
                className="rounded-2xl bg-[#F2F2EC] dark:bg-[#34362B] p-3 border border-[#1F1F1B]/10 flex items-center gap-2.5"
              >
                <GripVertical className="w-4 h-4 text-[#ABADA9] shrink-0 cursor-grab" />
                <div className="flex-1 min-w-0">
                  <p className="font-display text-lg leading-tight truncate">
                    {p.name}
                  </p>
                  <p className="text-xs text-[#52524A] dark:text-[#ABADA9] tabular-nums">
                    {formatPrice(p.price)} ·{' '}
                    {categories.find((c) => c.id === p.categoryId)?.name}
                  </p>
                </div>

                {/* Toggle Agotado / Disponible al instante */}
                <button
                  type="button"
                  onClick={() => void handleToggleAvailable(p.id)}
                  className={`min-h-[36px] px-2.5 rounded-lg text-xs font-bold cursor-pointer ${
                    p.available
                      ? 'bg-[#4FA33A]/15 text-[#3B8229] dark:text-[#86EFAC]'
                      : 'bg-[#FEE2E2] text-[#B91C1C]'
                  }`}
                >
                  {p.available ? 'Activo' : 'Agotado'}
                </button>

                <button
                  type="button"
                  onClick={() => void moveProduct(p.id, -1)}
                  disabled={idx === 0}
                  aria-label="Subir plato"
                  className="min-w-[32px] min-h-[36px] flex items-center justify-center rounded-lg hover:bg-black/5 disabled:opacity-30 cursor-pointer"
                >
                  <ArrowUp className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => void moveProduct(p.id, 1)}
                  disabled={idx === products.length - 1}
                  aria-label="Bajar plato"
                  className="min-w-[32px] min-h-[36px] flex items-center justify-center rounded-lg hover:bg-black/5 disabled:opacity-30 cursor-pointer"
                >
                  <ArrowDown className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setEditingProduct(p)}
                  aria-label={`Editar ${p.name}`}
                  className="min-w-[36px] min-h-[36px] flex items-center justify-center rounded-lg bg-[#E5E6DD] dark:bg-[#2A2B22] cursor-pointer"
                >
                  <Edit3 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        )}

        {/* TAB CATEGORÍAS */}
        {activeTab === 'categorias' && (
          <div className="space-y-3">
            <button
              type="button"
              onClick={() =>
                setEditingCategory({
                  id: `cat-${Date.now()}`,
                  name: '',
                  subtitle: '',
                  color: '#4FA33A',
                  textColor: '#FFFFFF',
                  icon: 'utensils',
                  order: categories.length + 1,
                })
              }
              className="w-full min-h-[46px] rounded-xl bg-[#4FA33A] text-white font-bold text-sm flex items-center justify-center gap-2 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Nueva categoría</span>
            </button>

            {categories.map((cat, idx) => (
              <div
                key={cat.id}
                draggable
                onDragStart={() => setDragCategoryId(cat.id)}
                onDragOver={(e) => e.preventDefault()}
                onDrop={() => void handleDropCategory(cat.id)}
                className="rounded-2xl bg-[#F2F2EC] dark:bg-[#34362B] p-3 border border-[#1F1F1B]/10 flex items-center gap-2.5"
              >
                <GripVertical className="w-4 h-4 text-[#ABADA9] shrink-0 cursor-grab" />
                <span
                  style={{background: cat.color}}
                  className="w-6 h-6 rounded-lg shrink-0"
                />
                <div className="flex-1 min-w-0">
                  <p className="font-display text-lg leading-tight truncate">
                    {cat.name}
                  </p>
                  <p className="text-xs text-[#52524A] dark:text-[#ABADA9] truncate">
                    {cat.subtitle}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => void moveCategory(cat.id, -1)}
                  disabled={idx === 0}
                  aria-label="Subir categoría"
                  className="min-w-[32px] min-h-[36px] flex items-center justify-center cursor-pointer disabled:opacity-30"
                >
                  <ArrowUp className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => void moveCategory(cat.id, 1)}
                  disabled={idx === categories.length - 1}
                  aria-label="Bajar categoría"
                  className="min-w-[32px] min-h-[36px] flex items-center justify-center cursor-pointer disabled:opacity-30"
                >
                  <ArrowDown className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setEditingCategory(cat)}
                  aria-label={`Editar categoría ${cat.name}`}
                  className="min-w-[36px] min-h-[36px] flex items-center justify-center rounded-lg bg-[#E5E6DD] dark:bg-[#2A2B22] cursor-pointer"
                >
                  <Edit3 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        )}

        {/* TAB AJUSTES Y RESPALDO */}
        {activeTab === 'ajustes' && (
          <form onSubmit={handleSaveSettings} className="space-y-4">
            <div className="rounded-2xl bg-[#F2F2EC] dark:bg-[#34362B] p-4 border border-[#1F1F1B]/10 space-y-3">
              <h2 className="font-display text-2xl">Configuración del local</h2>

              <div>
                <label className="block text-xs font-semibold mb-1">
                  Número WhatsApp (con código país 51)
                </label>
                <input
                  type="text"
                  value={settingsDraft.whatsapp}
                  onChange={(e) =>
                    setSettingsDraft({...settingsDraft, whatsapp: e.target.value})
                  }
                  className="w-full min-h-[44px] px-3 rounded-xl bg-[#E5E6DD] dark:bg-[#2A2B22] text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold mb-1">
                  Costo de delivery (S/ 0 = "A coordinar")
                </label>
                <input
                  type="number"
                  min="0"
                  step="0.5"
                  value={settingsDraft.deliveryFee}
                  onChange={(e) =>
                    setSettingsDraft({
                      ...settingsDraft,
                      deliveryFee: Number(e.target.value) || 0,
                    })
                  }
                  className="w-full min-h-[44px] px-3 rounded-xl bg-[#E5E6DD] dark:bg-[#2A2B22] text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold mb-1">
                  Aviso temporal en portada (ej: "Hoy no hay cuy")
                </label>
                <input
                  type="text"
                  value={settingsDraft.notice}
                  onChange={(e) =>
                    setSettingsDraft({...settingsDraft, notice: e.target.value})
                  }
                  placeholder="Dejar vacío para ocultar aviso"
                  className="w-full min-h-[44px] px-3 rounded-xl bg-[#E5E6DD] dark:bg-[#2A2B22] text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold mb-1">
                  Mensaje de bienvenida
                </label>
                <input
                  type="text"
                  value={settingsDraft.welcomeMessage}
                  onChange={(e) =>
                    setSettingsDraft({
                      ...settingsDraft,
                      welcomeMessage: e.target.value,
                    })
                  }
                  className="w-full min-h-[44px] px-3 rounded-xl bg-[#E5E6DD] dark:bg-[#2A2B22] text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold mb-1">
                  PIN de administración
                </label>
                <input
                  type="text"
                  value={settingsDraft.adminPin}
                  onChange={(e) =>
                    setSettingsDraft({...settingsDraft, adminPin: e.target.value})
                  }
                  className="w-full min-h-[44px] px-3 rounded-xl bg-[#E5E6DD] dark:bg-[#2A2B22] text-sm"
                />
              </div>

              <button
                type="submit"
                className="w-full min-h-[48px] rounded-xl bg-[#4FA33A] text-white font-bold text-sm flex items-center justify-center gap-2 cursor-pointer"
              >
                <Save className="w-4 h-4" />
                <span>Guardar ajustes</span>
              </button>
            </div>

            <div className="rounded-2xl bg-[#F2F2EC] dark:bg-[#34362B] p-4 border border-[#1F1F1B]/10 space-y-2.5">
              <h3 className="font-display text-xl">Respaldo JSON</h3>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={handleExportBackup}
                  className="min-h-[44px] px-3 rounded-xl bg-[#2A2B22] text-white text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Download className="w-4 h-4" />
                  <span>Exportar JSON</span>
                </button>
                <button
                  type="button"
                  onClick={() => importInputRef.current?.click()}
                  className="min-h-[44px] px-3 rounded-xl bg-[#3BB8E0] text-[#1F1F1B] text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Upload className="w-4 h-4" />
                  <span>Importar JSON</span>
                </button>
                <input
                  ref={importInputRef}
                  type="file"
                  accept="application/json"
                  className="hidden"
                  onChange={(e) => void handleImportBackup(e)}
                />
              </div>

              <button
                type="button"
                onClick={async () => {
                  await resetMenuToDefault();
                  notify('Carta restaurada a los valores originales.');
                }}
                className="w-full min-h-[42px] rounded-xl bg-[#FEE2E2] text-[#991B1B] text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" />
                <span>Restaurar carta de fábrica</span>
              </button>
            </div>
          </form>
        )}

        {/* TAB QR */}
        {activeTab === 'qr' && <QRGeneratorSection />}
      </div>

      {/* Modal edición de plato */}
      {editingProduct && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-end sm:items-center justify-center p-3">
          <form
            onSubmit={handleSaveProduct}
            className="w-full max-w-[460px] max-h-[88dvh] overflow-y-auto rounded-3xl bg-[#F2F2EC] dark:bg-[#2A2B22] p-5 space-y-3 shadow-2xl"
          >
            <h3 className="font-display text-2xl">
              {products.some((p) => p.id === editingProduct.id)
                ? 'Editar plato'
                : 'Crear plato'}
            </h3>

            <div>
              <label className="block text-xs font-semibold mb-1">Nombre *</label>
              <input
                required
                type="text"
                value={editingProduct.name}
                onChange={(e) =>
                  setEditingProduct({...editingProduct, name: e.target.value})
                }
                className="w-full min-h-[44px] px-3 rounded-xl bg-[#E5E6DD] dark:bg-[#34362B] text-sm"
              />
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className="block text-xs font-semibold mb-1">
                  Precio (S/) *
                </label>
                <input
                  required
                  type="number"
                  min="0"
                  step="0.5"
                  value={editingProduct.price}
                  onChange={(e) =>
                    setEditingProduct({
                      ...editingProduct,
                      price: Number(e.target.value) || 0,
                    })
                  }
                  className="w-full min-h-[44px] px-3 rounded-xl bg-[#E5E6DD] dark:bg-[#34362B] text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">
                  Categoría
                </label>
                <select
                  value={editingProduct.categoryId}
                  onChange={(e) =>
                    setEditingProduct({
                      ...editingProduct,
                      categoryId: e.target.value,
                    })
                  }
                  className="w-full min-h-[44px] px-2 rounded-xl bg-[#E5E6DD] dark:bg-[#34362B] text-sm"
                >
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold mb-1">
                Subtítulo manuscrito
              </label>
              <input
                type="text"
                value={editingProduct.tagline}
                onChange={(e) =>
                  setEditingProduct({...editingProduct, tagline: e.target.value})
                }
                className="w-full min-h-[44px] px-3 rounded-xl bg-[#E5E6DD] dark:bg-[#34362B] text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold mb-1">
                Descripción
              </label>
              <textarea
                rows={3}
                value={editingProduct.description}
                onChange={(e) =>
                  setEditingProduct({
                    ...editingProduct,
                    description: e.target.value,
                  })
                }
                className="w-full p-3 rounded-xl bg-[#E5E6DD] dark:bg-[#34362B] text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold mb-1">
                Foto del plato (URL o subir archivo)
              </label>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={editingProduct.image}
                  onChange={(e) =>
                    setEditingProduct({...editingProduct, image: e.target.value})
                  }
                  className="flex-1 min-h-[44px] px-3 rounded-xl bg-[#E5E6DD] dark:bg-[#34362B] text-xs"
                />
                <label className="min-h-[44px] px-3 rounded-xl bg-[#2A2B22] text-white text-xs font-bold flex items-center gap-1 cursor-pointer shrink-0">
                  <Upload className="w-3.5 h-3.5" />
                  <span>Subir</span>
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={async (e) => {
                      const file = e.target.files?.[0];
                      if (!file) return;
                      const dataUrl = await compressImageFile(file);
                      setEditingProduct({...editingProduct, image: dataUrl});
                    }}
                  />
                </label>
              </div>
            </div>

            <div>
              <span className="block text-xs font-semibold mb-1.5">Etiquetas</span>
              <div className="flex flex-wrap gap-1.5">
                {ALL_TAGS.map((tag) => {
                  const active = editingProduct.tags.includes(tag);
                  return (
                    <button
                      key={tag}
                      type="button"
                      onClick={() =>
                        setEditingProduct({
                          ...editingProduct,
                          tags: active
                            ? editingProduct.tags.filter((t) => t !== tag)
                            : [...editingProduct.tags, tag],
                        })
                      }
                      className={`px-2.5 py-1 rounded-lg text-xs font-semibold cursor-pointer ${
                        active
                          ? 'bg-[#4FA33A] text-white'
                          : 'bg-[#E5E6DD] dark:bg-[#34362B]'
                      }`}
                    >
                      {tag}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="flex items-center justify-between gap-2 pt-2">
              {products.some((p) => p.id === editingProduct.id) && (
                <button
                  type="button"
                  onClick={() => {
                    void handleDeleteProduct(editingProduct.id);
                    setEditingProduct(null);
                  }}
                  className="min-h-[44px] px-3 rounded-xl bg-[#FEE2E2] text-[#991B1B] text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                  <span>Eliminar</span>
                </button>
              )}
              <div className="flex gap-2 ml-auto">
                <button
                  type="button"
                  onClick={() => setEditingProduct(null)}
                  className="min-h-[44px] px-4 rounded-xl bg-[#E5E6DD] dark:bg-[#34362B] text-xs font-bold cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="min-h-[44px] px-5 rounded-xl bg-[#4FA33A] text-white text-xs font-bold cursor-pointer"
                >
                  Guardar
                </button>
              </div>
            </div>
          </form>
        </div>
      )}

      {/* Modal edición de categoría */}
      {editingCategory && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-end sm:items-center justify-center p-3">
          <form
            onSubmit={handleSaveCategory}
            className="w-full max-w-[440px] rounded-3xl bg-[#F2F2EC] dark:bg-[#2A2B22] p-5 space-y-3 shadow-2xl"
          >
            <h3 className="font-display text-2xl">Categoría</h3>
            <div>
              <label className="block text-xs font-semibold mb-1">Nombre *</label>
              <input
                required
                type="text"
                value={editingCategory.name}
                onChange={(e) =>
                  setEditingCategory({...editingCategory, name: e.target.value})
                }
                className="w-full min-h-[44px] px-3 rounded-xl bg-[#E5E6DD] dark:bg-[#34362B] text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Subtítulo</label>
              <input
                type="text"
                value={editingCategory.subtitle}
                onChange={(e) =>
                  setEditingCategory({
                    ...editingCategory,
                    subtitle: e.target.value,
                  })
                }
                className="w-full min-h-[44px] px-3 rounded-xl bg-[#E5E6DD] dark:bg-[#34362B] text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">
                Color o gradiente CSS
              </label>
              <input
                type="text"
                value={editingCategory.color}
                onChange={(e) =>
                  setEditingCategory({...editingCategory, color: e.target.value})
                }
                className="w-full min-h-[44px] px-3 rounded-xl bg-[#E5E6DD] dark:bg-[#34362B] text-xs font-mono"
              />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setEditingCategory(null)}
                className="min-h-[44px] px-4 rounded-xl bg-[#E5E6DD] dark:bg-[#34362B] text-xs font-bold cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="submit"
                className="min-h-[44px] px-5 rounded-xl bg-[#4FA33A] text-white text-xs font-bold cursor-pointer"
              >
                Guardar
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
