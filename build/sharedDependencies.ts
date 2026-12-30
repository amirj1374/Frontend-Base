// Resolve shared dependencies from the app even when UI Kit lives in a sibling checkout.
export const sharedDependencies = ['vue', 'pinia', 'vuetify', 'vue-router', 'axios', 'vue3-perfect-scrollbar'];

// Inspect physical package roots, independent of chunk names and minification.
export function checkSharedModules(ids: Iterable<string>) {
  const roots = new Map<string, string>();
  for (const id of ids) {
    const path = id.replaceAll('\\', '/').split('?')[0];
    if (path.startsWith('\0')) continue;
    // Inspect emitted modules, not build-time type imports or discarded dependencies.
    if (/\/apexcharts\/dist\/apexcharts\.ssr\./.test(path)) throw new Error('Chart SSR runtime in browser bundle: ' + path);
    if (/\/(vue3-lottie\/|lottie-web\/build\/player\/lottie(?:\.min)?\.js$)/.test(path))
      throw new Error('Full Lottie runtime in browser bundle: ' + path);
    const match = /^(.*\/node_modules\/)(axios|vue3-perfect-scrollbar|perfect-scrollbar)\//.exec(path);
    if (!match) continue;
    const [, root, name] = match;
    const previous = roots.get(name);
    if (previous && previous !== root) throw new Error('Duplicate ' + name + ' in bundle: ' + previous + ' and ' + root);
    roots.set(name, root);
  }
}
