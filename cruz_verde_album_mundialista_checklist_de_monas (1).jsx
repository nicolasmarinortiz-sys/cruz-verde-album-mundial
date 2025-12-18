import React, { useEffect, useMemo, useRef, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Progress } from "@/components/ui/progress";
import {
  Search,
  ShieldCheck,
  Sticker,
  Download,
  Upload,
  Trash2,
  Filter,
  CircleHelp,
  BadgeCheck,
  CopyPlus,
  MinusCircle,
  PlusCircle,
  Sparkles,
} from "lucide-react";

/**
 * CRUZ VERDE - Álbum Mundialista
 * Página/SPA para marcar “monas” (stickers):
 * - Estado: No la tengo / La tengo / Duplicada (con contador)
 * - Filtros: Todos / Faltan / Tengo / Duplicadas
 * - Búsqueda
 * - Progreso
 * - Persistencia en localStorage
 * - Importar/Exportar JSON
 *
 * Nota: Esto es una maqueta funcional lista para integrar con backend (si quisieras login, multi-usuario, etc.)
 */

// --------- Branding (aprox. Cruz Verde) ----------
const BRAND = {
  green: "#0A8F3E", // verde cruz
  darkGreen: "#076B2F",
  yellow: "#FFD100", // franja amarilla
  ink: "#0F172A",
};

// --------- Datos base de ejemplo ----------
// Puedes reemplazar esto por tu catálogo real (jugadores/selecciones) o por una carga desde API.
const DEFAULT_STICKERS = Array.from({ length: 120 }, (_, i) => {
  const n = i + 1;
  const group = n <= 24 ? "Colombia" : n <= 48 ? "Grupo A" : n <= 72 ? "Grupo B" : n <= 96 ? "Grupo C" : "Leyendas";
  return {
    id: `M-${String(n).padStart(3, "0")}`,
    name:
      group === "Colombia"
        ? `COL ${n}`
        : group === "Leyendas"
        ? `Leyenda ${n - 96}`
        : `Sticker ${n}`,
    group,
    rarity: group === "Leyendas" ? "Especial" : n % 17 === 0 ? "Brillante" : "Normal",
  };
});

// --------- Persistencia ----------
const STORAGE_KEY = "cv_mundial_album_v1";

function safeJsonParse(value) {
  try {
    return JSON.parse(value);
  } catch {
    return null;
  }
}

function downloadText(filename, text) {
  const blob = new Blob([text], { type: "application/json;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

function classNames(...xs) {
  return xs.filter(Boolean).join(" ");
}

function HeaderBrand() {
  return (
    <div className="w-full">
      {/* Top brand strip */}
      <div
        className="h-2 w-full"
        style={{ background: `linear-gradient(90deg, ${BRAND.green}, ${BRAND.yellow})` }}
      />

      <div className="mx-auto max-w-6xl px-4 py-5">
        <div className="flex items-center gap-3">
          {/* Logo Cruz Verde */}
          <div className="h-12 w-auto">
            <img
              src="/Logotipo_Cruz_Verde.svg.png"
              alt="Cruz Verde"
              className="h-12 w-auto object-contain"
            />
          </div>

          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-xl font-semibold tracking-tight" style={{ color: BRAND.ink }}>
                Álbum Mundialista
              </h1>
              <Badge className="rounded-full" style={{ backgroundColor: BRAND.yellow, color: BRAND.ink }}>
                Cruz Verde
              </Badge>
            </div>
            <p className="text-sm text-slate-600">
              Marca tus <span className="font-medium">monas</span>, controla duplicadas y mira tu progreso.
            </p>
          </div>

          <div className="ml-auto hidden items-center gap-2 md:flex">
            <Badge variant="secondary" className="rounded-full">
              <ShieldCheck className="mr-1 h-4 w-4" />
              Guardado local
            </Badge>
            <Badge variant="secondary" className="rounded-full">
              <Sticker className="mr-1 h-4 w-4" />
              Checklist
            </Badge>
          </div>
        </div>
      </div>
    </div>
  );
}

function StatPill({ icon: Icon, label, value, accent }) {
  return (
    <div className="flex items-center gap-3 rounded-2xl border bg-white px-4 py-3 shadow-sm">
      <div
        className="grid h-10 w-10 place-items-center rounded-2xl"
        style={{ background: accent ? accent : "#F1F5F9" }}
      >
        <Icon className="h-5 w-5" style={{ color: accent ? BRAND.ink : "#334155" }} />
      </div>
      <div className="min-w-0">
        <div className="text-xs text-slate-500">{label}</div>
        <div className="text-lg font-semibold leading-tight" style={{ color: BRAND.ink }}>
          {value}
        </div>
      </div>
    </div>
  );
}

function StickerRow({ s, state, onSetCount }) {
  const count = state?.count ?? 0;
  const have = count >= 1;
  const dup = count >= 2;

  const rarityBadge =
    s.rarity === "Especial" ? (
      <Badge className="rounded-full" style={{ backgroundColor: BRAND.yellow, color: BRAND.ink }}>
        <Sparkles className="mr-1 h-3.5 w-3.5" /> Especial
      </Badge>
    ) : s.rarity === "Brillante" ? (
      <Badge className="rounded-full" style={{ backgroundColor: BRAND.green, color: "white" }}>
        Brillante
      </Badge>
    ) : (
      <Badge variant="secondary" className="rounded-full">
        Normal
      </Badge>
    );

  return (
    <div className="flex items-center gap-3 rounded-2xl border bg-white p-3 shadow-sm">
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2">
          <div className="font-semibold" style={{ color: BRAND.ink }}>
            {s.id}
          </div>
          <div className="truncate text-sm text-slate-600">{s.name}</div>
        </div>
        <div className="mt-1 flex flex-wrap items-center gap-2">
          <Badge variant="outline" className="rounded-full">
            {s.group}
          </Badge>
          {rarityBadge}
          {have && !dup && (
            <Badge className="rounded-full" style={{ backgroundColor: "#E8FFF0", color: BRAND.darkGreen }}>
              <BadgeCheck className="mr-1 h-3.5 w-3.5" /> La tengo
            </Badge>
          )}
          {dup && (
            <Badge className="rounded-full" style={{ backgroundColor: "#FFF7CC", color: BRAND.ink }}>
              <CopyPlus className="mr-1 h-3.5 w-3.5" /> Duplicada
            </Badge>
          )}
          {!have && (
            <Badge variant="secondary" className="rounded-full">
              Me falta
            </Badge>
          )}
        </div>
      </div>

      <div className="flex items-center gap-2">
        <Button
          variant="outline"
          size="icon"
          className="rounded-2xl"
          onClick={() => onSetCount(Math.max(0, count - 1))}
          aria-label="Restar"
        >
          <MinusCircle className="h-5 w-5" />
        </Button>

        <div
          className={classNames(
            "grid min-w-[3.5rem] place-items-center rounded-2xl border px-3 py-2 text-sm font-semibold",
            have ? "bg-white" : "bg-slate-50"
          )}
          style={{ color: BRAND.ink }}
          title="Cantidad que tienes"
        >
          {count}
        </div>

        <Button
          size="icon"
          className="rounded-2xl"
          style={{ backgroundColor: BRAND.green }}
          onClick={() => onSetCount(count + 1)}
          aria-label="Sumar"
        >
          <PlusCircle className="h-5 w-5" />
        </Button>
      </div>
    </div>
  );
}

export default function App() {
  const [stickers, setStickers] = useState(DEFAULT_STICKERS);
  const [counts, setCounts] = useState(() => {
    const raw = typeof window !== "undefined" ? window.localStorage.getItem(STORAGE_KEY) : null;
    const parsed = raw ? safeJsonParse(raw) : null;
    return parsed?.counts ?? {};
  });

  const [q, setQ] = useState("");
  const [filter, setFilter] = useState("all");
  const [group, setGroup] = useState("all");
  const [helpOpen, setHelpOpen] = useState(false);
  const fileInputRef = useRef(null);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify({ counts }));
    } catch {
      // ignore
    }
  }, [counts]);

  const groups = useMemo(() => {
    const gs = new Set(stickers.map((s) => s.group));
    return ["all", ...Array.from(gs).sort()];
  }, [stickers]);

  const stats = useMemo(() => {
    const total = stickers.length;
    let have = 0;
    let dup = 0;
    for (const s of stickers) {
      const c = counts[s.id]?.count ?? 0;
      if (c >= 1) have += 1;
      if (c >= 2) dup += 1;
    }
    const missing = total - have;
    const pct = total === 0 ? 0 : Math.round((have / total) * 100);
    return { total, have, missing, dup, pct };
  }, [stickers, counts]);

  const filtered = useMemo(() => {
    const query = q.trim().toLowerCase();
    return stickers
      .filter((s) => {
        if (group !== "all" && s.group !== group) return false;

        const c = counts[s.id]?.count ?? 0;
        if (filter === "missing" && c >= 1) return false;
        if (filter === "have" && c < 1) return false;
        if (filter === "dup" && c < 2) return false;

        if (!query) return true;
        return (
          s.id.toLowerCase().includes(query) ||
          s.name.toLowerCase().includes(query) ||
          s.group.toLowerCase().includes(query)
        );
      })
      .sort((a, b) => a.id.localeCompare(b.id));
  }, [stickers, counts, q, filter, group]);

  function setCount(id, count) {
    setCounts((prev) => {
      const next = { ...prev };
      if (count <= 0) {
        delete next[id];
      } else {
        next[id] = { count };
      }
      return next;
    });
  }

  function exportData() {
    const payload = {
      exportedAt: new Date().toISOString(),
      app: "cv_mundial_album",
      version: 1,
      counts,
      stickers: stickers.map(({ id, name, group, rarity }) => ({ id, name, group, rarity })),
    };
    downloadText(`cruzverde_album_mundial_${new Date().toISOString().slice(0, 10)}.json`, JSON.stringify(payload, null, 2));
  }

  async function importData(file) {
    const text = await file.text();
    const data = safeJsonParse(text);
    if (!data || typeof data !== "object") throw new Error("Archivo inválido");

    // Importa counts si existe
    if (data.counts && typeof data.counts === "object") {
      setCounts(data.counts);
    }

    // Importa stickers si el archivo trae catálogo (opcional)
    if (Array.isArray(data.stickers) && data.stickers.length) {
      setStickers(
        data.stickers.map((s) => ({
          id: String(s.id ?? ""),
          name: String(s.name ?? "Sticker"),
          group: String(s.group ?? "General"),
          rarity: String(s.rarity ?? "Normal"),
        }))
      );
    }
  }

  function resetAll() {
    setCounts({});
  }

  return (
    <div className="min-h-screen bg-slate-50">
      <HeaderBrand />

      <div className="mx-auto max-w-6xl px-4 pb-10">
        {/* Top controls */}
        <div className="grid gap-4 md:grid-cols-12">
          <Card className="md:col-span-8 rounded-3xl shadow-sm">
            <CardHeader className="pb-2">
              <CardTitle className="flex items-center gap-2 text-base">
                <Search className="h-4 w-4" />
                Buscar y filtrar
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid gap-3 md:grid-cols-12">
                <div className="md:col-span-6">
                  <Input
                    value={q}
                    onChange={(e) => setQ(e.target.value)}
                    placeholder="Busca por código (M-001), nombre, grupo..."
                    className="rounded-2xl"
                  />
                </div>

                <div className="md:col-span-3">
                  <Select value={filter} onValueChange={setFilter}>
                    <SelectTrigger className="rounded-2xl">
                      <SelectValue placeholder="Estado" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">Todas</SelectItem>
                      <SelectItem value="missing">Me faltan</SelectItem>
                      <SelectItem value="have">Las tengo</SelectItem>
                      <SelectItem value="dup">Duplicadas</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="md:col-span-3">
                  <Select value={group} onValueChange={setGroup}>
                    <SelectTrigger className="rounded-2xl">
                      <SelectValue placeholder="Grupo" />
                    </SelectTrigger>
                    <SelectContent>
                      {groups.map((g) => (
                        <SelectItem key={g} value={g}>
                          {g === "all" ? "Todos los grupos" : g}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="md:col-span-12 flex flex-wrap items-center justify-between gap-2 pt-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge variant="secondary" className="rounded-full">
                      <Filter className="mr-1 h-3.5 w-3.5" />
                      {filtered.length} resultados
                    </Badge>
                    <Button
                      variant="ghost"
                      className="rounded-2xl"
                      onClick={() => {
                        setQ("");
                        setFilter("all");
                        setGroup("all");
                      }}
                    >
                      Limpiar
                    </Button>
                  </div>

                  <div className="flex items-center gap-2">
                    <Button variant="outline" className="rounded-2xl" onClick={() => setHelpOpen(true)}>
                      <CircleHelp className="mr-2 h-4 w-4" />
                      ¿Cómo funciona?
                    </Button>

                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button className="rounded-2xl" style={{ backgroundColor: BRAND.green }}>
                          Acciones
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end" className="rounded-2xl">
                        <DropdownMenuLabel>Datos</DropdownMenuLabel>
                        <DropdownMenuItem onClick={exportData}>
                          <Download className="mr-2 h-4 w-4" /> Exportar JSON
                        </DropdownMenuItem>
                        <DropdownMenuItem onClick={() => fileInputRef.current?.click()}>
                          <Upload className="mr-2 h-4 w-4" /> Importar JSON
                        </DropdownMenuItem>
                        <DropdownMenuSeparator />
                        <DropdownMenuItem
                          className="text-red-600 focus:text-red-600"
                          onClick={resetAll}
                        >
                          <Trash2 className="mr-2 h-4 w-4" /> Reiniciar álbum
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept="application/json"
                      className="hidden"
                      onChange={async (e) => {
                        const file = e.target.files?.[0];
                        if (!file) return;
                        try {
                          await importData(file);
                        } catch (err) {
                          alert("No se pudo importar. Verifica que sea un JSON válido del álbum.");
                        } finally {
                          e.target.value = "";
                        }
                      }}
                    />
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="md:col-span-4 rounded-3xl shadow-sm">
            <CardHeader className="pb-2">
              <CardTitle className="text-base">Tu progreso</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <div className="text-sm text-slate-600">Completado</div>
                  <div className="text-sm font-semibold" style={{ color: BRAND.ink }}>
                    {stats.pct}%
                  </div>
                </div>
                <Progress value={stats.pct} />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <StatPill icon={BadgeCheck} label="Tengo" value={stats.have} accent="#E8FFF0" />
                <StatPill icon={Sticker} label="Faltan" value={stats.missing} accent="#EEF2FF" />
                <StatPill icon={CopyPlus} label="Duplicadas" value={stats.dup} accent="#FFF7CC" />
                <StatPill icon={ShieldCheck} label="Total" value={stats.total} accent="#F1F5F9" />
              </div>

              <div className="rounded-2xl border bg-white p-3 text-xs text-slate-600">
                Tip: usa <span className="font-medium">+ / −</span> para ajustar la cantidad. Si queda en 2 o más, cuenta como
                <span className="font-medium"> duplicada</span>.
              </div>
            </CardContent>
          </Card>
        </div>

        {/* List */}
        <div className="mt-5">
          <div className="flex items-center justify-between gap-3 pb-3">
            <div className="text-sm text-slate-600">
              Mostrando <span className="font-semibold" style={{ color: BRAND.ink }}>{filtered.length}</span> de {stickers.length}
            </div>
            <div className="hidden sm:flex items-center gap-2">
              <Badge className="rounded-full" style={{ backgroundColor: BRAND.green, color: "white" }}>
                <BadgeCheck className="mr-1 h-3.5 w-3.5" /> La tengo
              </Badge>
              <Badge className="rounded-full" style={{ backgroundColor: BRAND.yellow, color: BRAND.ink }}>
                <CopyPlus className="mr-1 h-3.5 w-3.5" /> Duplicada
              </Badge>
              <Badge variant="secondary" className="rounded-full">
                Me falta
              </Badge>
            </div>
          </div>

          <div className="grid gap-3">
            {filtered.map((s) => (
              <StickerRow
                key={s.id}
                s={s}
                state={counts[s.id]}
                onSetCount={(c) => setCount(s.id, c)}
              />
            ))}
          </div>
        </div>

        <Dialog open={helpOpen} onOpenChange={setHelpOpen}>
          <DialogContent className="rounded-3xl">
            <DialogHeader>
              <DialogTitle>Cómo usar el álbum</DialogTitle>
              <DialogDescription>
                Esta página es una maqueta funcional estilo Cruz Verde para que los clientes marquen sus monas del Mundial.
              </DialogDescription>
            </DialogHeader>

            <div className="space-y-3 text-sm text-slate-700">
              <div className="rounded-2xl border bg-white p-3">
                <div className="font-semibold" style={{ color: BRAND.ink }}>1) Marcar monas</div>
                <div className="text-slate-600">Usa <span className="font-medium">+</span> para sumar unidades y <span className="font-medium">−</span> para restar.</div>
              </div>
              <div className="rounded-2xl border bg-white p-3">
                <div className="font-semibold" style={{ color: BRAND.ink }}>2) Duplicadas</div>
                <div className="text-slate-600">Si una mona tiene <span className="font-medium">2 o más</span>, queda marcada como duplicada.</div>
              </div>
              <div className="rounded-2xl border bg-white p-3">
                <div className="font-semibold" style={{ color: BRAND.ink }}>3) Guardado</div>
                <div className="text-slate-600">El progreso queda guardado en tu navegador (localStorage). Puedes exportar/importar JSON.</div>
              </div>
              <div className="rounded-2xl border bg-white p-3">
                <div className="font-semibold" style={{ color: BRAND.ink }}>4) Integración (si lo llevan a producción)</div>
                <div className="text-slate-600">Se puede conectar a login, base de datos y QR en tienda para una campaña omnicanal.</div>
              </div>
            </div>

            <DialogFooter>
              <Button className="rounded-2xl" style={{ backgroundColor: BRAND.green }} onClick={() => setHelpOpen(false)}>
                Listo
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        <footer className="mt-10 rounded-3xl border bg-white p-5">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <div className="text-sm text-slate-600">
              Hecho para campaña Mundialista — <span className="font-semibold" style={{ color: BRAND.ink }}>Cruz Verde</span>
            </div>
            <div className="text-xs text-slate-500">
              Prototipo UI/UX • Sin backend • Datos de ejemplo
            </div>
          </div>
        </footer>
      </div>
    </div>
  );
}
