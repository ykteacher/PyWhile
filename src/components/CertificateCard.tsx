import React, { useMemo, useState } from 'react';
import { Award, Download, User } from 'lucide-react';

interface CertificateCardProps {
  userCodes: Record<number, string>;
}

function deriveCertificateId(userCodes: Record<number, string>): string {
  const joined = Object.keys(userCodes)
    .sort((a, b) => Number(a) - Number(b))
    .map((k) => userCodes[Number(k)] || '')
    .join('|');
  let hash = 2166136261;
  for (let i = 0; i < joined.length; i++) {
    hash ^= joined.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  const hex = (hash >>> 0).toString(16).toUpperCase().padStart(8, '0');
  return `PYW-${hex.slice(0, 4)}-${hex.slice(4, 8)}`;
}

function slugifyFileName(name: string): string {
  return (
    name
      .trim()
      .toLowerCase()
      .replace(/ğ/g, 'g')
      .replace(/ü/g, 'u')
      .replace(/ş/g, 's')
      .replace(/ı/g, 'i')
      .replace(/ö/g, 'o')
      .replace(/ç/g, 'c')
      .replace(/[^a-z0-9]+/g, '_')
      .replace(/^_+|_+$/g, '') || 'ogrenci'
  );
}

export const CertificateCard: React.FC<CertificateCardProps> = ({ userCodes }) => {
  const [studentName, setStudentName] = useState('');

  const todayFormatted = useMemo(() => {
    try {
      return new Intl.DateTimeFormat('tr-TR', {
        day: 'numeric',
        month: 'long',
        year: 'numeric',
      }).format(new Date());
    } catch {
      return new Date().toLocaleDateString('tr-TR');
    }
  }, []);

  const certificateId = useMemo(() => deriveCertificateId(userCodes), [userCodes]);
  const displayName = studentName.trim() || 'Değerli Öğrenci';

  const handleDownloadPng = () => {
    const canvas = document.createElement('canvas');
    const W = 1600;
    const H = 1130;
    canvas.width = W;
    canvas.height = H;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Background parchment/ivory canvas
    ctx.fillStyle = '#FCFBF7';
    ctx.fillRect(0, 0, W, H);

    // Subtle top accent band
    const topGrad = ctx.createLinearGradient(0, 0, W, 0);
    topGrad.addColorStop(0, '#0284C7');
    topGrad.addColorStop(0.5, '#0F172A');
    topGrad.addColorStop(1, '#D97706');
    ctx.fillStyle = topGrad;
    ctx.fillRect(0, 0, W, 16);

    // Double hairline borders
    ctx.strokeStyle = '#0F172A';
    ctx.lineWidth = 4;
    ctx.strokeRect(48, 48, W - 96, H - 96);

    ctx.strokeStyle = '#CBD5E1';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(64, 64, W - 128, H - 128);

    // Corner gold ornaments
    const drawCorner = (x: number, y: number, dx: number, dy: number) => {
      ctx.strokeStyle = '#D97706';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(x, y + dy * 42);
      ctx.lineTo(x, y);
      ctx.lineTo(x + dx * 42, y);
      ctx.stroke();
    };
    drawCorner(76, 76, 1, 1);
    drawCorner(W - 76, 76, -1, 1);
    drawCorner(76, H - 76, 1, -1);
    drawCorner(W - 76, H - 76, -1, -1);

    // Brand mark
    ctx.textAlign = 'center';
    ctx.fillStyle = '#0284C7';
    ctx.font = '700 28px "DM Sans", sans-serif';
    ctx.fillText('PyWhile', W / 2, 168);

    // Main title
    ctx.fillStyle = '#0F172A';
    ctx.font = '700 62px "Bricolage Grotesque", Georgia, serif';
    ctx.fillText('Başarı Sertifikası', W / 2, 260);

    // Divider line
    ctx.strokeStyle = '#D97706';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(W / 2 - 120, 296);
    ctx.lineTo(W / 2 + 120, 296);
    ctx.stroke();

    // Subtitle
    ctx.fillStyle = '#475569';
    ctx.font = '500 24px "DM Sans", sans-serif';
    ctx.fillText('Bu sertifika, aşağıdaki öğrencimize verilmiştir:', W / 2, 365);

    // Student Name
    ctx.fillStyle = '#0F172A';
    ctx.font = '700 58px "Bricolage Grotesque", Georgia, serif';
    ctx.fillText(displayName, W / 2, 465);

    // Underline below name
    ctx.strokeStyle = '#CBD5E1';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(W / 2 - 340, 495);
    ctx.lineTo(W / 2 + 340, 495);
    ctx.stroke();

    // Achievement text
    ctx.fillStyle = '#334155';
    ctx.font = '400 26px "DM Sans", sans-serif';
    ctx.fillText(
      'Python while Döngüsü interaktif öğrenme serisindeki',
      W / 2,
      570
    );
    ctx.fillStyle = '#0F172A';
    ctx.font = '600 28px "DM Sans", sans-serif';
    ctx.fillText(
      '10 uygulamalı alıştırmayı ve tüm bonus şifreleri (10 / 10)',
      W / 2,
      616
    );
    ctx.fillStyle = '#334155';
    ctx.font = '400 26px "DM Sans", sans-serif';
    ctx.fillText(
      'başarıyla tamamlayarak bu sertifikayı almaya hak kazanmıştır.',
      W / 2,
      662
    );

    // Seal circle center
    const sx = W / 2;
    const sy = 800;
    ctx.fillStyle = '#0F172A';
    ctx.beginPath();
    ctx.arc(sx, sy, 66, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#D97706';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(sx, sy, 56, 0, Math.PI * 2);
    ctx.stroke();

    ctx.fillStyle = '#FBBF24';
    ctx.font = '700 26px "IBM Plex Mono", monospace';
    ctx.fillText('10/10', sx, sy + 2);
    ctx.fillStyle = '#E2E8F0';
    ctx.font = '600 13px "DM Sans", sans-serif';
    ctx.fillText('TAM BAŞARI', sx, sy + 24);

    // Bottom columns: Date & Verification ID
    ctx.textAlign = 'left';
    ctx.fillStyle = '#64748B';
    ctx.font = '500 17px "DM Sans", sans-serif';
    ctx.fillText('TARİH', 160, 935);
    ctx.fillStyle = '#0F172A';
    ctx.font = '600 24px "DM Sans", sans-serif';
    ctx.fillText(todayFormatted, 160, 972);

    ctx.textAlign = 'right';
    ctx.fillStyle = '#64748B';
    ctx.font = '500 17px "DM Sans", sans-serif';
    ctx.fillText('DOĞRULAMA KODU', W - 160, 935);
    ctx.fillStyle = '#0F172A';
    ctx.font = '600 24px "IBM Plex Mono", monospace';
    ctx.fillText(certificateId, W - 160, 972);

    // Trigger download
    const dataUrl = canvas.toDataURL('image/png');
    const a = document.createElement('a');
    a.href = dataUrl;
    a.download = `pywhile_sertifika_${slugifyFileName(displayName)}.png`;
    a.click();
  };

  return (
    <section className="space-y-5">
      {/* Personalization Controls */}
      <div className="print-hidden flex flex-wrap items-end justify-between gap-4 rounded-xl border border-amber-200 bg-amber-50/70 p-5 dark:border-amber-800/70 dark:bg-amber-950/30">
        <div className="w-full max-w-md">
          <div className="mb-1.5 flex items-center gap-2 text-xs font-semibold text-amber-900 dark:text-amber-200">
            <Award className="h-4 w-4 text-amber-600 dark:text-amber-400" />
            Sürpriz Ödülün Açıldı: Python while Döngüsü Sertifikası
          </div>
          <label
            htmlFor="certificate-student-name"
            className="block text-xs text-amber-900/80 dark:text-amber-100/80"
          >
            Sertifikanın üzerinde görünecek adını ve soyadını yaz:
          </label>
          <div className="relative mt-2">
            <User className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              id="certificate-student-name"
              type="text"
              value={studentName}
              onChange={(e) => setStudentName(e.target.value)}
              placeholder="Örn: Zeynep Yılmaz"
              maxLength={48}
              className="w-full rounded-lg border border-amber-300 bg-white py-2.5 pl-9 pr-3 text-sm font-medium text-slate-900 placeholder:text-slate-400 focus:border-sky-500 focus:outline-none dark:border-amber-700 dark:bg-slate-950 dark:text-slate-100"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={handleDownloadPng}
            className="inline-flex items-center gap-2 whitespace-nowrap rounded-lg bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-slate-800 dark:bg-amber-400 dark:text-slate-950 dark:hover:bg-amber-300"
          >
            <Download className="h-4 w-4" />
            PNG Olarak İndir
          </button>
        </div>
      </div>

      {/* Rendered Certificate Preview */}
      <div className="certificate-printable relative mx-auto overflow-hidden rounded-xl border border-slate-300 bg-[#FCFBF7] text-slate-900 shadow-sm">
        {/* Top gradient bar */}
        <div
          aria-hidden="true"
          className="h-2.5 w-full bg-gradient-to-r from-sky-600 via-slate-900 to-amber-500"
        />

        <div className="p-5 sm:p-8">
          <div className="relative border-2 border-slate-900 p-2">
            <div className="relative border border-slate-300 px-6 py-10 text-center sm:px-12 sm:py-14">
              {/* Subtle corner accents */}
              <span aria-hidden="true" className="absolute left-2 top-2 h-6 w-6 border-l-2 border-t-2 border-amber-500" />
              <span aria-hidden="true" className="absolute right-2 top-2 h-6 w-6 border-r-2 border-t-2 border-amber-500" />
              <span aria-hidden="true" className="absolute bottom-2 left-2 h-6 w-6 border-b-2 border-l-2 border-amber-500" />
              <span aria-hidden="true" className="absolute bottom-2 right-2 h-6 w-6 border-b-2 border-r-2 border-amber-500" />

              <p className="font-display text-sm font-bold tracking-wide text-sky-700">
                PyWhile
              </p>

              <h2 className="mt-3 font-display text-3xl font-bold tracking-tight text-slate-900 sm:text-5xl">
                Başarı Sertifikası
              </h2>

              <div aria-hidden="true" className="mx-auto mt-4 h-0.5 w-28 bg-amber-500" />

              <p className="mt-6 text-sm text-slate-600 sm:text-base">
                Bu sertifika, aşağıdaki öğrencimize verilmiştir:
              </p>

              <p className="mx-auto mt-4 max-w-2xl border-b border-slate-300 pb-3 font-display text-2xl font-bold text-slate-900 sm:text-4xl">
                {displayName}
              </p>

              <p className="mx-auto mt-6 max-w-2xl text-sm leading-relaxed text-slate-700 sm:text-base">
                Python <code className="font-mono font-semibold text-sky-800">while</code> döngüsü interaktif öğrenme serisindeki{' '}
                <strong className="font-semibold text-slate-900">10 uygulamalı alıştırmayı ve tüm bonus şifreleri (10 / 10)</strong>{' '}
                başarıyla tamamlayarak bu sertifikayı almaya hak kazanmıştır.
              </p>

              {/* Center Emblem Seal */}
              <div className="mx-auto mt-8 flex h-24 w-24 flex-col items-center justify-center rounded-full border-4 border-amber-500 bg-slate-900 text-center text-white">
                <span className="font-mono text-lg font-bold leading-none text-amber-400 tabular-nums">
                  10/10
                </span>
                <span className="mt-1 text-[10px] font-semibold tracking-wider text-slate-200">
                  TAM BAŞARI
                </span>
              </div>

              {/* Footer details */}
              <div className="mt-8 flex flex-wrap items-end justify-between gap-6 border-t border-slate-200 pt-6 text-left">
                <div>
                  <p className="text-[11px] font-medium tracking-wider text-slate-500">TARİH</p>
                  <p className="mt-1 text-sm font-semibold text-slate-900">{todayFormatted}</p>
                </div>
                <div className="text-left sm:text-right">
                  <p className="text-[11px] font-medium tracking-wider text-slate-500">
                    DOĞRULAMA KODU
                  </p>
                  <p className="mt-1 font-mono text-sm font-semibold text-slate-900 tabular-nums">
                    {certificateId}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
