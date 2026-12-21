import { computed, inject, provide, shallowRef, watch, type ComputedRef, type InjectionKey, type ShallowRef } from 'vue';
import { useRoute } from 'vue-router';
import {
  buildNavIndex,
  createNavHistory,
  type MenuItem,
  type NavEntry,
  type NavHistory,
  type NavIndex,
  type NavNode
} from '@amirjalili1374/ui-kit';
import { runtimeConfig } from '@/config/runtime';
import { useAccessStore } from '@/stores/access';
import { useAuthStore } from '@/stores/auth';
import { productionNavigation, withPagePermissions } from './menu';

export interface AppNavigation {
  index: ComputedRef<NavIndex>;
  activeEntry: ComputedRef<NavEntry | undefined>;
  trail: ComputedRef<NavEntry[]>;
  history: ComputedRef<NavHistory>;
  tree: ShallowRef<NavNode[]>;
}

const navigationKey: InjectionKey<AppNavigation> = Symbol('AppNavigation');

/** Short, non-reversible tag for a user id (FNV-1a), so storage keys never contain usernames. */
export function scopeTag(value: string): string {
  let hash = 0x811c9dc5;
  for (let i = 0; i < value.length; i++) {
    hash ^= value.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193) >>> 0;
  }
  return hash.toString(36);
}

/** History scope: auth mode + hashed user id → users and DEMO sessions never share lists. */
export function navigationScope(authMode: string, userId: string | undefined): string {
  return `${authMode}:${scopeTag(userId || 'anonymous')}`;
}

export function shouldLoadDevFixture(env: { DEV: boolean }, authMode: string): boolean {
  return env.DEV && authMode === 'demo';
}

/** Creates the navigation context once (FullLayout) and provides it to sidebar, header and breadcrumbs. */
export function provideAppNavigation(): AppNavigation {
  const access = useAccessStore();
  const auth = useAuthStore();
  const route = useRoute();
  const tree = shallowRef<NavNode[]>(withPagePermissions(productionNavigation));

  if (shouldLoadDevFixture(import.meta.env, runtimeConfig.authMode)) {
    void import('./devNavigationFixture').then(({ devNavigationFixture }) => {
      tree.value = [...tree.value, ...devNavigationFixture];
    });
  }

  // Same decision as the route guard: array → any of them, string → that one, none → public.
  const isAllowed = (permission: unknown) =>
    Array.isArray(permission) ? access.canAccessAny(permission as string[]) : access.canAccessApi(permission as string);

  const index = computed(() => buildNavIndex(tree.value, isAllowed));
  const activeEntry = computed(() => index.value.matchRoute(route.path));
  const trail = computed(() => (activeEntry.value ? index.value.trail(activeEntry.value.id) : []));
  const history = computed(() =>
    createNavHistory({ scope: navigationScope(runtimeConfig.authMode, auth.claims?.sub || auth.claims?.preferred_username) })
  );

  watch(
    [() => activeEntry.value?.id, history],
    ([id]) => {
      if (id) history.value.recordVisit(id);
    },
    { immediate: true }
  );

  const navigation: AppNavigation = { index, activeEntry, trail, history, tree };
  provide(navigationKey, navigation);
  return navigation;
}

/** Same visible tree in the `MenuItem` shape used by the horizontal header menu. */
export function navIndexToMenu(index: NavIndex, ids: string[] = index.rootIds): MenuItem[] {
  return ids
    .map((id) => index.get(id))
    .filter((entry): entry is NavEntry => !!entry)
    .map((entry) => ({
      title: entry.title,
      icon: entry.icon as MenuItem['icon'],
      to: entry.to,
      children: entry.childIds.length ? navIndexToMenu(index, entry.childIds) : undefined
    }));
}

export function useAppNavigation(): AppNavigation {
  const navigation = inject(navigationKey, null);
  if (!navigation) throw new Error('useAppNavigation() requires provideAppNavigation() in a parent layout.');
  return navigation;
}
