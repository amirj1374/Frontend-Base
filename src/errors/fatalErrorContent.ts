import { messages } from '@/messages';
import type { AppErrorKind } from './appError';

/** What the fatal (startup) error view shows for a given error kind. */
export interface FatalErrorContent {
  title: string;
  description: string;
  help: string;
  /** Shown in the details box when the error carries no message. */
  fallbackDetail: string;
  /** Whether reloading can plausibly help (controls the retry action). */
  retryable: boolean;
}

const { errors } = messages;

const AUTH_CONTENT: FatalErrorContent = {
  title: errors.auth,
  description: errors.authUnavailable,
  help: errors.authHelp,
  fallbackDetail: errors.unknownAuth,
  retryable: true
};

const fromGroup = (group: { title: string; description: string; help: string }, retryable: boolean): FatalErrorContent => ({
  ...group,
  fallbackDetail: errors.fatal.unknownDetail,
  retryable
});

/**
 * Maps a startup failure to user-facing content.
 *
 * Authentication, initialization and unknown failures (e.g. Keycloak could not
 * be initialized) keep the original authentication content, so the existing
 * page looks exactly as before for those cases.
 */
export function describeFatalError(kind?: AppErrorKind): FatalErrorContent {
  switch (kind) {
    case 'configuration':
      return fromGroup(errors.fatal.configuration, false);
    case 'network':
    case 'timeout':
      return fromGroup(errors.fatal.network, true);
    case 'server':
      return fromGroup(errors.fatal.server, true);
    case 'forbidden':
      return {
        title: errors.forbidden,
        description: errors.forbiddenDescription,
        help: errors.forbiddenHelp,
        fallbackDetail: errors.fatal.unknownDetail,
        retryable: false
      };
    case 'not-found':
    case 'validation':
    case 'conflict':
      return fromGroup(errors.fatal.general, true);
    case 'unauthenticated':
    case 'initialization':
    case 'unknown':
    case undefined:
    default:
      return AUTH_CONTENT;
  }
}
