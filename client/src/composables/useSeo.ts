import { onMounted, onUnmounted } from 'vue';

export function useSeo(opts: { title: string; description?: string; image?: string }) {
  let prevTitle = '';
  onMounted(() => {
    prevTitle = document.title;
    document.title = opts.title;
    setMeta('description', opts.description);
    setMeta('og:title', opts.title, true);
    setMeta('og:description', opts.description, true);
    if (opts.image) setMeta('og:image', opts.image, true);
    setLinkCanonical();
  });
  onUnmounted(() => { if (prevTitle) document.title = prevTitle; });
}

function setMeta(name: string, content?: string, property = false) {
  if (!content) return;
  const attr = property ? 'property' : 'name';
  let el = document.head.querySelector(`meta[${attr}="${name}"]`);
  if (!el) { el = document.createElement('meta'); el.setAttribute(attr, name); document.head.appendChild(el); }
  el.setAttribute('content', content);
}

function setLinkCanonical() {
  let el = document.head.querySelector('link[rel="canonical"]') as HTMLLinkElement | null;
  if (!el) { el = document.createElement('link'); el.rel = 'canonical'; document.head.appendChild(el); }
  el.href = window.location.origin + window.location.pathname;
}
