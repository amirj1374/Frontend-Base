import '@/scss/style.scss';
import { bootstrapApplication } from '@/app/bootstrap';
import { mountFatalError } from '@/app/fatalError';

void bootstrapApplication().catch(mountFatalError);
