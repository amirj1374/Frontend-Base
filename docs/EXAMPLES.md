# Cookbook مثال‌ها

این مثال‌ها کوتاه‌اند و برای copy/paste در feature جدید طراحی شده‌اند.

## 1. Permission برای route، menu و action

```ts
import { useAccess } from '@/composables/useAccess';

const { can } = useAccess();
// approvedPermission comes from the approved backend contract.
const canCreate = computed(() => can(approvedPermission));
```

```vue
<v-btn v-if="canCreate">ثبت درخواست</v-btn>
```

برای مجموعه permissionها از policy مشترک استفاده کنید؛ permission code جدید را فقط با قرارداد backend اضافه کنید.

## 2. route محافظت‌شده

```ts
{
  path: '/example',
  name: 'example',
  component: () => import('@/views/example/ExamplePage.vue'),
  meta: { requiresAuth: true, permission: approvedPermission }
}
```

Router guard مجوز را ارزیابی می‌کند؛ guard موازی در صفحه نسازید.

## 3. service با transport canonical

```ts
import axiosInstance from '@/services/axiosInstance';

const response = await axiosInstance.get('/example');
```

در component مستقیماً Axios جدید نسازید. خطاهای API از normalizer برنامه عبور می‌کنند.

## 4. منوی صفحه

مدخل را در `productionNavigation` اضافه کنید. `FullLayout.vue` مدل مشترک را برای sidebar،
منوی هدر و جستجو فراهم می‌کند. [راهنمای ناوبری](architecture/NAVIGATION.md)

## 5. UI Kit Customizer

```vue
<AppCustomizerControls
  :text-field-border-radius="radius"
  :text-field-variant="variant"
  :text-field-height="height"
  :text-scale="scale"
  @update:text-field-border-radius="radius = $event"
  @update:text-field-variant="variant = $event"
  @update:text-field-height="height = $event"
  @update:text-scale="scale = $event"
  @apply="save"
/>
```

## 6. تست feature جدید

```bash
bun run typecheck
bun run test
bun run build
git diff --check
```

نمونهٔ زندهٔ کامپوننت‌ها (جدول داده، فرم، دیالوگ، لودینگ) در مسیر `/components` (`src/views/ComponentShowcase.vue`) قرار دارد.
