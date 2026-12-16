(() => {
  'use strict';

  // El plazo se comparte entre todas las descargas externas del arranque.
  const CDN_TIMEOUT_MS = 3000;
  const scripts = [
    { cdn: 'https://cdn.jsdelivr.net/npm/chart.js@4.4.1/dist/chart.umd.min.js', local: '/vendor/chart.umd.min.js', ready: () => !!window.Chart },
    { cdn: 'https://code.jquery.com/jquery-3.7.1.min.js', local: '/vendor/jquery-3.7.1.min.js', ready: () => !!window.jQuery },
    { cdn: 'https://cdn.jsdelivr.net/npm/jsbarcode@3.11.6/dist/JsBarcode.all.min.js', local: '/vendor/JsBarcode.all.min.js', ready: () => !!window.JsBarcode },
    { cdn: 'https://cdn.jsdelivr.net/npm/pdfjs-dist@3.11.174/build/pdf.min.js', local: '/vendor/pdf.min.js', ready: () => !!window.pdfjsLib },
    { cdn: 'https://cdn.jsdelivr.net/npm/jspdf@2.5.1/dist/jspdf.umd.min.js', local: '/vendor/jspdf.umd.min.js', ready: () => !!window.jspdf?.jsPDF },
    { cdn: 'https://cdn.jsdelivr.net/npm/jspdf-autotable@3.5.31/dist/jspdf.plugin.autotable.min.js', local: '/vendor/jspdf.plugin.autotable.min.js', ready: () => !!window.jspdf?.jsPDF?.API?.autoTable },
    { cdn: 'https://cdn.jsdelivr.net/npm/xlsx@0.18.5/dist/xlsx.full.min.js', local: '/vendor/xlsx.full.min.js', ready: () => !!window.XLSX },
    { cdn: 'https://cdn.jsdelivr.net/npm/tesseract.js@5.0.4/dist/tesseract.min.js', local: '/vendor/tesseract.min.js', ready: () => !!window.Tesseract },
    { cdn: 'https://cdn.datatables.net/2.0.8/js/dataTables.min.js', local: '/vendor/dataTables.min.js', ready: () => !!(window.DataTable || window.jQuery?.fn?.dataTable) },
  ];
  const styles = [
    { cdn: 'https://cdn.datatables.net/2.0.8/css/dataTables.dataTables.min.css' },
    { cdn: 'https://cdnjs.cloudflare.com/ajax/libs/font-awesome/4.7.0/css/font-awesome.min.css', fontAwesome: true },
  ];

  async function downloadResources() {
    const contents = new Map();
    if (navigator.onLine === false) return contents;
    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), CDN_TIMEOUT_MS);
    try {
      await Promise.all([...scripts, ...styles].map(async (resource) => {
        try {
          const response = await fetch(resource.cdn, { signal: controller.signal, credentials: 'omit' });
          if (response.ok) contents.set(resource.cdn, await response.text());
        } catch (_error) {
          // El recurso local se utiliza si la descarga falla o vence el plazo.
        }
      }));
    } finally {
      window.clearTimeout(timer);
    }
    return contents;
  }

  function loadScript(src) {
    return new Promise((resolve, reject) => {
      const script = document.createElement('script');
      script.src = src;
      script.onload = () => resolve();
      script.onerror = () => reject(new Error(`No se pudo cargar ${src}`));
      document.head.appendChild(script);
    });
  }

  async function loadLibrary(resource, content) {
    if (content) {
      // Solo se ejecuta el contenido elegido. Una descarga tardía no ejecuta scripts.
      const url = URL.createObjectURL(new Blob([content], { type: 'text/javascript' }));
      try {
        await loadScript(url);
        if (resource.ready()) return;
      } catch (_error) {
        // Puede fallar si la política del navegador impide scripts blob.
      } finally {
        URL.revokeObjectURL(url);
      }
    }
    if (!resource.ready()) await loadScript(resource.local);
    if (!resource.ready()) throw new Error(`No se pudo inicializar ${resource.local}`);
  }

  function applyStyle(resource, content) {
    if (!content) return;
    const css = content.replace(/url\(([^)]+)\)/gi, (match, raw) => {
      const value = raw.trim().replace(/^['"]|['"]$/g, '');
      if (value.startsWith('data:') || value.startsWith('#')) return match;
      try {
        const url = new URL(value, resource.cdn);
        const target = resource.fontAwesome
          ? `/vendor/font-awesome/fonts/${url.pathname.split('/').pop()}${url.search}${url.hash}`
          : url.href;
        return `url("${target}")`;
      } catch (_error) {
        return match;
      }
    });
    const style = document.createElement('style');
    style.textContent = css;
    const appStyle = document.querySelector('link[href="/styles.css"]');
    document.head.insertBefore(style, appStyle);
  }

  async function start() {
    const contents = await downloadResources();
    styles.forEach((resource) => applyStyle(resource, contents.get(resource.cdn)));
    for (const resource of scripts) {
      await loadLibrary(resource, contents.get(resource.cdn));
    }
    await loadScript('/app.js');
  }

  function boot() {
    start().catch(() => {
      document.body.classList.remove('auth-loading');
      const message = document.createElement('p');
      message.setAttribute('role', 'alert');
      message.textContent = 'No se pudieron cargar los recursos del sistema. Recarga la página o contacta al administrador.';
      document.body.prepend(message);
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot, { once: true });
  } else {
    boot();
  }
})();
