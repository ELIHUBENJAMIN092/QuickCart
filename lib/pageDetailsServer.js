import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { siteUrl } from "@/lib/seo";
import { cleanVersion, extractPageAssets } from "@/lib/pageDetails";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";

const PACKAGE_FALLBACK = { version: "0.0.0", dependencies: {}, devDependencies: {} };
const FETCH_TIMEOUT_MS = 15000;
const SYNC_CACHE_MS = 60 * 1000;

let adminSync = { at: 0, promise: null };

function readPackageJson() {
  try {
    return JSON.parse(fs.readFileSync(path.join(process.cwd(), "package.json"), "utf8"));
  } catch {
    return PACKAGE_FALLBACK;
  }
}

function git(args) {
  try {
    return execFileSync("git", args, {
      cwd: process.cwd(),
      encoding: "utf8",
      timeout: 2000,
      stdio: ["ignore", "pipe", "ignore"],
    }).trim();
  } catch {
    return "";
  }
}

function getBuildId() {
  try {
    return fs.readFileSync(path.join(process.cwd(), ".next", "BUILD_ID"), "utf8").trim();
  } catch {
    return "";
  }
}

// Versión actual de la página según el despliegue (Vercel) o el último commit local.
export function getPageVersionInfo() {
  const pkg = readPackageJson();
  const isVercel = Boolean(process.env.VERCEL);
  let commitSha = String(process.env.VERCEL_GIT_COMMIT_SHA || "").trim();
  let commitMessage = String(process.env.VERCEL_GIT_COMMIT_MESSAGE || "").trim();
  let branch = String(process.env.VERCEL_GIT_COMMIT_REF || "").trim();
  let commitDate = "";
  let dirty = false;

  if (!commitSha) {
    commitSha = git(["rev-parse", "HEAD"]);
    if (commitSha) {
      commitMessage = commitMessage || git(["log", "-1", "--pretty=%s"]);
      branch = branch || git(["rev-parse", "--abbrev-ref", "HEAD"]);
      commitDate = git(["log", "-1", "--format=%cI"]);
      dirty = Boolean(git(["status", "--porcelain"]));
    }
  }

  const shortSha = commitSha ? commitSha.slice(0, 7) : "";
  const version = shortSha || String(process.env.VERCEL_DEPLOYMENT_ID || "").trim() || getBuildId() || `v${pkg.version || "0.0.0"}`;

  return {
    version,
    shortSha,
    commitSha,
    commitMessage,
    branch,
    commitDate: commitDate || null,
    environment: String(process.env.VERCEL_ENV || process.env.NODE_ENV || "development"),
    hosting: isVercel ? "Vercel" : "Local",
    dirty,
    packageVersion: pkg.version || "",
    siteUrl,
  };
}

function configured(...names) {
  return names.every((name) => Boolean(String(process.env[name] || "").trim()));
}

function supabaseHost() {
  try {
    return new URL(process.env.NEXT_PUBLIC_SUPABASE_URL).hostname;
  } catch {
    return "";
  }
}

// Componentes tecnológicos y versiones que usa la tienda, leídos de package.json y del entorno.
export function getTechComponents() {
  const pkg = readPackageJson();
  const deps = { ...(pkg.devDependencies || {}), ...(pkg.dependencies || {}) };
  const version = (name) => cleanVersion(deps[name]) || "—";
  const isVercel = Boolean(process.env.VERCEL);
  const supabaseConfigured = configured("NEXT_PUBLIC_SUPABASE_URL", "NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY");
  const upstashConfigured = configured("UPSTASH_REDIS_REST_URL", "UPSTASH_REDIS_REST_TOKEN");
  const deunaConfigured = configured("DEUNA_PRIVATE_API_KEY", "DEUNA_STORE_CODE");
  const geminiConfigured = configured("GEMINI_API_KEY");
  const analyticsConfigured = configured("NEXT_PUBLIC_GA_ID");
  const supabase = supabaseHost();

  return [
    { group: "Núcleo", name: "Next.js", version: version("next"), detail: "Framework web: App Router, SSR y rutas API", status: "Activo", active: true },
    { group: "Núcleo", name: "React", version: version("react"), detail: "Interfaz de usuario y componentes", status: "Activo", active: true },
    { group: "Núcleo", name: "Node.js", version: process.version.replace(/^v/, ""), detail: "Entorno de ejecución del servidor", status: "Activo", active: true },
    { group: "Núcleo", name: "TypeScript", version: version("typescript"), detail: "Tipado y configuración del proyecto", status: "Activo", active: true },
    {
      group: "Alojamiento",
      name: "Vercel",
      version: isVercel ? String(process.env.VERCEL_ENV || "desplegado") : "Local",
      detail: isVercel
        ? `Región ${process.env.VERCEL_REGION || "automática"} · CDN y despliegues`
        : "Servidor de desarrollo local (sin Vercel)",
      status: isVercel ? "Activo" : "Local",
      active: isVercel,
    },
    {
      group: "Datos y servicios",
      name: "Supabase",
      version: version("@supabase/supabase-js"),
      detail: supabase ? `${supabase} · Base de datos, auth y storage` : "Base de datos, auth y storage",
      status: supabaseConfigured ? "Configurado" : "Sin configurar",
      active: supabaseConfigured,
    },
    {
      group: "Datos y servicios",
      name: "@supabase/ssr",
      version: version("@supabase/ssr"),
      detail: "Sesiones y cookies en servidor y cliente",
      status: supabaseConfigured ? "Configurado" : "Sin configurar",
      active: supabaseConfigured,
    },
    {
      group: "Datos y servicios",
      name: "Upstash Redis",
      version: "REST",
      detail: "Rate limit y bloqueo de IPs",
      status: upstashConfigured ? "Configurado" : "Sin configurar",
      active: upstashConfigured,
    },
    {
      group: "Datos y servicios",
      name: "DeUna",
      version: "API",
      detail: "Pagos en línea",
      status: deunaConfigured ? "Configurado" : "Sin configurar",
      active: deunaConfigured,
    },
    {
      group: "Datos y servicios",
      name: "Google Gemini",
      version: version("@google/genai"),
      detail: "Asistente IA del chat",
      status: geminiConfigured ? "Configurado" : "Sin configurar",
      active: geminiConfigured,
    },
    { group: "Interfaz", name: "Tailwind CSS", version: version("tailwindcss"), detail: "Estilos utilitarios de la tienda y el panel", status: "Activo", active: true },
    { group: "Interfaz", name: "lucide-react", version: version("lucide-react"), detail: "Iconografía", status: "Activo", active: true },
    { group: "Interfaz", name: "react-icons", version: version("react-icons"), detail: "Iconos adicionales", status: "Activo", active: true },
    { group: "Medios y documentos", name: "pdf-lib", version: version("pdf-lib"), detail: "Generación del catálogo PDF", status: "Activo", active: true },
    { group: "Medios y documentos", name: "qrcode", version: version("qrcode"), detail: "Códigos QR del catálogo y productos", status: "Activo", active: true },
    { group: "Medios y documentos", name: "Sharp", version: version("sharp"), detail: "Optimización de imágenes", status: "Activo", active: true },
    {
      group: "Utilidades",
      name: "Google Analytics / GTM",
      version: version("@next/third-parties"),
      detail: analyticsConfigured ? "Analítica con consentimiento de cookies" : "Google Analytics sin ID configurado",
      status: analyticsConfigured ? "Configurado" : "Sin configurar",
      active: analyticsConfigured,
    },
    { group: "Utilidades", name: "Zod", version: version("zod"), detail: "Validación de datos en las API", status: "Activo", active: true },
    { group: "Utilidades", name: "Axios", version: version("axios"), detail: "Cliente HTTP del panel", status: "Activo", active: true },
    { group: "Utilidades", name: "react-hot-toast", version: version("react-hot-toast"), detail: "Notificaciones del panel", status: "Activo", active: true },
  ];
}

function getAdminOrNull() {
  try {
    return createSupabaseAdminClient();
  } catch {
    return null;
  }
}

async function registerPageVersion(supabase, info) {
  const { data: existing, error: existingError } = await supabase
    .from("page_versions")
    .select("*")
    .eq("version", info.version)
    .maybeSingle();
  if (existingError) throw existingError;
  if (existing) return existing;

  const { data, error } = await supabase
    .from("page_versions")
    .insert({
      version: info.version,
      commit_sha: info.commitSha,
      commit_message: info.commitMessage,
      branch: info.branch,
      environment: info.environment,
      updated_at: info.commitDate || new Date().toISOString(),
    })
    .select("*")
    .single();
  if (error) {
    // Otra instancia pudo registrar la misma versión al mismo tiempo.
    if (error.code === "23505") {
      const { data: raced } = await supabase.from("page_versions").select("*").eq("version", info.version).maybeSingle();
      if (raced) return raced;
    }
    throw error;
  }
  return data;
}

// Registra la versión actual si es nueva. Sin cliente usa service role con caché corta.
export function syncPageVersion(client) {
  if (client) {
    const info = getPageVersionInfo();
    return registerPageVersion(client, info);
  }
  if (adminSync.promise && Date.now() - adminSync.at < SYNC_CACHE_MS) return adminSync.promise;
  const promise = (async () => {
    const admin = getAdminOrNull();
    if (!admin) return null;
    return registerPageVersion(admin, getPageVersionInfo());
  })();
  adminSync = { at: Date.now(), promise };
  return promise;
}

async function timedFetch(url, { decode = false } = {}) {
  const started = Date.now();
  const response = await fetch(url, {
    cache: "no-store",
    signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
    headers: { accept: "text/html,application/json" },
  });
  const buffer = await response.arrayBuffer();
  return {
    ok: response.ok,
    status: response.status,
    ms: Date.now() - started,
    bytes: buffer.byteLength,
    text: decode ? new TextDecoder().decode(buffer) : "",
  };
}

const MEASURED_ENDPOINTS = [
  { path: "/api/product/list", label: "Productos de la tienda", countKey: "products" },
  { path: "/api/categories", label: "Categorías", countKey: "categories" },
  { path: "/api/commerce-settings", label: "Configuración de la tienda", countKey: null },
  { path: "/api/catalog-web", label: "Catálogo web", countKey: null },
  { path: "/api/trusted-brands", label: "Marcas de confianza", countKey: "brands" },
];

async function fetchAssets(origin, urls) {
  const results = [];
  const batchSize = 6;
  for (let index = 0; index < urls.length; index += batchSize) {
    const batch = urls.slice(index, index + batchSize);
    const batchResults = await Promise.all(
      batch.map(async (url) => {
        try {
          const response = await fetch(new URL(url, origin), {
            cache: "no-store",
            signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
          });
          const buffer = await response.arrayBuffer();
          return { url, bytes: buffer.byteLength, ok: response.ok };
        } catch {
          return { url, bytes: 0, ok: false };
        }
      })
    );
    results.push(...batchResults);
  }
  return results;
}

// Descarga la portada y sus recursos JS/CSS, y mide los endpoints de datos clave.
export async function measurePagePerformance(origin) {
  const home = await timedFetch(`${origin}/`, { decode: true });
  const assetUrls = extractPageAssets(home.text);
  const assetResults = await fetchAssets(origin, assetUrls);

  let jsBytes = 0;
  let cssBytes = 0;
  let otherBytes = 0;
  for (const asset of assetResults) {
    if (asset.url.includes(".css")) cssBytes += asset.bytes;
    else if (asset.url.includes(".js")) jsBytes += asset.bytes;
    else otherBytes += asset.bytes;
  }

  const endpoints = await Promise.all(
    MEASURED_ENDPOINTS.map(async ({ path, label, countKey }) => {
      try {
        const result = await timedFetch(`${origin}${path}`, { decode: true });
        let records = null;
        if (result.ok && result.text) {
          try {
            const json = JSON.parse(result.text);
            if (countKey && Array.isArray(json[countKey])) records = json[countKey].length;
          } catch {
            records = null;
          }
        }
        return { path, label, ok: result.ok, status: result.status, ms: result.ms, bytes: result.bytes, records };
      } catch {
        return { path, label, ok: false, status: 0, ms: null, bytes: 0, records: null };
      }
    })
  );

  const okEndpoints = endpoints.filter((endpoint) => endpoint.ok && endpoint.ms !== null);
  const dataMs = okEndpoints.length ? Math.max(...okEndpoints.map((endpoint) => endpoint.ms)) : 0;
  const dataBytes = endpoints.reduce((sum, endpoint) => sum + endpoint.bytes, 0);
  const assets = {
    count: assetResults.length,
    failed: assetResults.filter((asset) => !asset.ok).length,
    jsBytes,
    cssBytes,
    otherBytes,
  };

  return {
    html_ms: home.ms,
    html_bytes: home.bytes,
    js_bytes: jsBytes,
    css_bytes: cssBytes,
    total_bytes: home.bytes + jsBytes + cssBytes + otherBytes,
    data_ms: dataMs,
    data_bytes: dataBytes,
    details: {
      measuredAt: new Date().toISOString(),
      home: { status: home.status, ms: home.ms, bytes: home.bytes },
      assets,
      endpoints,
    },
  };
}
