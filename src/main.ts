import '@/scss/style.scss';
import { mountFatalError } from '@/app/fatalError';
import { startApplication } from '@/app/start';

// Dynamic import: configuration is validated while the app modules evaluate, so
// a broken `.env` must surface in the fatal view instead of a blank page.
void startApplication(() => import('@/app/bootstrap'), mountFatalError);
