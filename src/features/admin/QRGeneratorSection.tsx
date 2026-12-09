/**
 * Generador de códigos QR con branding de ANTONIO:
 * - QR por mesa (?mesa=N) o QR general de la carta
 * - Descarga directa en PNG o SVG
 * - Hoja imprimible A4 con diseño "ESCANÉAME PE!" de la carta impresa
 */
import React, {useEffect, useState} from 'react';
import QRCode from 'qrcode';
import {Check, Copy, Download, Printer, QrCode} from 'lucide-react';
import {useAppStore} from '../../store/useAppStore';

const TABLE_PRESETS = ['1', '2', '3', '4', '5', '6', 'Barra', 'Terraza'];

export const QRGeneratorSection: React.FC = () => {
  const settings = useAppStore((s) => s.settings);
  const [tableInput, setTableInput] = useState('1');
  const [isGeneralMenu, setIsGeneralMenu] = useState(false);
  const [baseUrl, setBaseUrl] = useState(
    typeof window !== 'undefined' ? window.location.origin : 'https://antonio.pe'
  );
  const [qrPngUrl, setQrPngUrl] = useState<string>('');
  const [qrSvgString, setQrSvgString] = useState<string>('');
  const [copiedLink, setCopiedLink] = useState(false);

  const targetUrl = isGeneralMenu
    ? `${baseUrl.replace(/\/$/, '')}/`
    : `${baseUrl.replace(/\/$/, '')}/?mesa=${encodeURIComponent(tableInput.trim() || '1')}`;

  useEffect(() => {
    let cancelled = false;
    async function generate() {
      try {
        const png = await QRCode.toDataURL(targetUrl, {
          width: 512,
          margin: 2,
          color: {dark: '#1F1F1B', light: '#F2F2EC'},
        });
        const svg = await QRCode.toString(targetUrl, {
          type: 'svg',
          margin: 2,
          color: {dark: '#1F1F1B', light: '#F2F2EC'},
        });
        if (!cancelled) {
          setQrPngUrl(png);
          setQrSvgString(svg);
        }
      } catch {
        // Ignorar errores transitorios al escribir URL
      }
    }
    void generate();
    return () => {
      cancelled = true;
    };
  }, [targetUrl]);

  const downloadFile = (href: string, filename: string) => {
    const a = document.createElement('a');
    a.href = href;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  };

  const handleDownloadPng = () => {
    if (!qrPngUrl) return;
    const name = isGeneralMenu
      ? 'qr-carta-antonio.png'
      : `qr-mesa-${tableInput.trim() || '1'}-antonio.png`;
    downloadFile(qrPngUrl, name);
  };

  const handleDownloadSvg = () => {
    if (!qrSvgString) return;
    const blob = new Blob([qrSvgString], {type: 'image/svg+xml;charset=utf-8'});
    const url = URL.createObjectURL(blob);
    const name = isGeneralMenu
      ? 'qr-carta-antonio.svg'
      : `qr-mesa-${tableInput.trim() || '1'}-antonio.svg`;
    downloadFile(url, name);
    URL.revokeObjectURL(url);
  };

  const handleCopyUrl = async () => {
    try {
      await navigator.clipboard.writeText(targetUrl);
      setCopiedLink(true);
      window.setTimeout(() => setCopiedLink(false), 2000);
    } catch {
      // Portapapeles no disponible
    }
  };

  return (
    <div className="space-y-4">
      <div className="rounded-2xl bg-[#F2F2EC] dark:bg-[#34362B] p-4 border border-[#1F1F1B]/10 space-y-3 print:hidden">
        <div className="flex items-center gap-2">
          <QrCode className="w-5 h-5 text-[#4FA33A]" />
          <h3 className="font-display text-2xl text-[#1F1F1B] dark:text-[#F2F2EC]">
            QR para ver la carta en el local
          </h3>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => setIsGeneralMenu(false)}
            className={`min-h-[42px] px-3 rounded-xl text-xs font-bold cursor-pointer transition-colors ${
              !isGeneralMenu
                ? 'bg-[#2A2B22] text-white dark:bg-[#4FA33A]'
                : 'bg-[#E5E6DD] dark:bg-[#2A2B22] text-[#1F1F1B] dark:text-[#D9DAD0]'
            }`}
          >
            QR por Mesa
          </button>
          <button
            type="button"
            onClick={() => setIsGeneralMenu(true)}
            className={`min-h-[42px] px-3 rounded-xl text-xs font-bold cursor-pointer transition-colors ${
              isGeneralMenu
                ? 'bg-[#2A2B22] text-white dark:bg-[#4FA33A]'
                : 'bg-[#E5E6DD] dark:bg-[#2A2B22] text-[#1F1F1B] dark:text-[#D9DAD0]'
            }`}
          >
            QR Carta General
          </button>
        </div>

        {!isGeneralMenu && (
          <div className="space-y-2">
            <label htmlFor="qr-mesa" className="block text-xs font-semibold">
              Elige o escribe tu mesa / zona
            </label>
            <div className="flex flex-wrap gap-1.5">
              {TABLE_PRESETS.map((preset) => {
                const selected = tableInput.trim() === preset;
                return (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => setTableInput(preset)}
                    className={`min-h-[34px] px-2.5 rounded-lg text-xs font-bold cursor-pointer transition-colors ${
                      selected
                        ? 'bg-[#4FA33A] text-white shadow-xs'
                        : 'bg-[#E5E6DD] dark:bg-[#2A2B22] text-[#1F1F1B] dark:text-[#D9DAD0]'
                    }`}
                  >
                    {/^\d+$/.test(preset) ? `Mesa ${preset}` : preset}
                  </button>
                );
              })}
            </div>
            <input
              id="qr-mesa"
              type="text"
              value={tableInput}
              onChange={(e) => setTableInput(e.target.value)}
              placeholder="Ej: 7, VIP, Terraza..."
              className="w-full min-h-[44px] px-3 rounded-xl bg-[#E5E6DD] dark:bg-[#2A2B22] border border-[#1F1F1B]/15 text-sm"
            />
          </div>
        )}

        <div>
          <label htmlFor="qr-domain" className="block text-xs font-semibold mb-1">
            Enlace del local
          </label>
          <input
            id="qr-domain"
            type="url"
            value={baseUrl}
            onChange={(e) => setBaseUrl(e.target.value)}
            className="w-full min-h-[44px] px-3 rounded-xl bg-[#E5E6DD] dark:bg-[#2A2B22] border border-[#1F1F1B]/15 text-xs font-mono"
          />
        </div>

        <div className="flex items-center justify-between gap-2 rounded-xl bg-white/70 dark:bg-[#2A2B22]/70 px-3 py-2 border border-[#1F1F1B]/8 dark:border-white/10">
          <p className="text-[11px] text-[#52524A] dark:text-[#ABADA9] break-all font-mono">
            {targetUrl}
          </p>
          <button
            type="button"
            onClick={handleCopyUrl}
            className="shrink-0 min-h-[34px] px-2.5 rounded-lg bg-[#2A2B22] dark:bg-[#4FA33A] text-white text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer"
          >
            {copiedLink ? (
              <>
                <Check className="w-3.5 h-3.5 text-[#86EFAC] dark:text-white" />
                <span>¡Copiado!</span>
              </>
            ) : (
              <>
                <Copy className="w-3.5 h-3.5" />
                <span>Copiar</span>
              </>
            )}
          </button>
        </div>

        <div className="grid grid-cols-3 gap-2 pt-1">
          <button
            type="button"
            onClick={handleDownloadPng}
            className="min-h-[44px] px-2 rounded-xl bg-[#4FA33A] text-white text-xs font-bold flex items-center justify-center gap-1 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            <span>PNG</span>
          </button>
          <button
            type="button"
            onClick={handleDownloadSvg}
            className="min-h-[44px] px-2 rounded-xl bg-[#2A2B22] text-white text-xs font-bold flex items-center justify-center gap-1 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            <span>SVG</span>
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="min-h-[44px] px-2 rounded-xl bg-[#3BB8E0] text-[#1F1F1B] text-xs font-bold flex items-center justify-center gap-1 cursor-pointer"
          >
            <Printer className="w-3.5 h-3.5" />
            <span>Hoja A4</span>
          </button>
        </div>
      </div>

      {/* Vista previa / Tarjeta imprimible A4 con branding ANTONIO */}
      <div className="rounded-3xl bg-[#2A2B22] text-[#D9DAD0] p-6 text-center border-4 border-[#4FA33A]/50 shadow-xl print:shadow-none print:border-2 print:mx-auto print:max-w-[380px]">
        <p className="font-display text-4xl tracking-wider text-[#D9DAD0]">
          ANTONIO
        </p>
        <p className="font-brand-sub text-xs tracking-widest uppercase text-[#ABADA9]">
          Lomos &amp; Costillas · Huancayo
        </p>

        <div className="mt-4 inline-block px-4 py-1 rounded-lg bg-[#4FA33A] text-white font-script text-lg ribbon-tag">
          ¡Aquí no te hagas palta, pide nomas!
        </div>

        <div className="mt-5 mx-auto w-56 h-56 p-3 rounded-2xl bg-[#F2F2EC] shadow-inner flex items-center justify-center">
          {qrPngUrl && (
            <img
              src={qrPngUrl}
              alt={`Código QR ${isGeneralMenu ? 'Carta' : `Mesa ${tableInput}`}`}
              className="w-full h-full object-contain"
            />
          )}
        </div>

        <p className="mt-4 font-display text-2xl tracking-wider text-white">
          {isGeneralMenu
            ? 'ESCANÉAME PE · CARTA DIGITAL'
            : `ESCANÉAME PE · MESA ${tableInput || '1'}`}
        </p>
        <p className="text-xs text-[#ABADA9] mt-1">
          Apunta con tu cámara · Pide directo sin descargar nada
        </p>
        <p className="text-[11px] text-[#ABADA9] mt-2">
          {settings.address} · WhatsApp {settings.displayPhone}
        </p>
      </div>
    </div>
  );
};
