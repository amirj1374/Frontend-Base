import { describe, expect, it } from 'vitest';
import { describeFatalError } from './fatalErrorContent';
import { messages } from '@/messages';
import type { AppErrorKind } from './appError';

describe('describeFatalError', () => {
  it('keeps the existing authentication content for auth/initialization/unknown failures', () => {
    for (const kind of [undefined, 'unauthenticated', 'initialization', 'unknown'] as const) {
      expect(describeFatalError(kind)).toEqual({
        title: messages.errors.auth,
        description: messages.errors.authUnavailable,
        help: messages.errors.authHelp,
        fallbackDetail: messages.errors.unknownAuth,
        retryable: true
      });
    }
  });

  it('does not offer retry for configuration errors (a reload cannot fix them)', () => {
    expect(describeFatalError('configuration')).toMatchObject({
      title: messages.errors.fatal.configuration.title,
      retryable: false
    });
  });

  it('offers retry for transient network, timeout and server failures', () => {
    for (const kind of ['network', 'timeout', 'server'] as const) {
      expect(describeFatalError(kind).retryable).toBe(true);
    }
    expect(describeFatalError('network').title).toBe(messages.errors.fatal.network.title);
    expect(describeFatalError('timeout').title).toBe(messages.errors.fatal.network.title);
    expect(describeFatalError('server').title).toBe(messages.errors.fatal.server.title);
  });

  it('uses the existing forbidden content without retry', () => {
    expect(describeFatalError('forbidden')).toMatchObject({
      title: messages.errors.forbidden,
      description: messages.errors.forbiddenDescription,
      retryable: false
    });
  });

  it('returns Persian content for every error kind', () => {
    const kinds: AppErrorKind[] = [
      'network',
      'timeout',
      'unauthenticated',
      'forbidden',
      'not-found',
      'validation',
      'conflict',
      'server',
      'configuration',
      'initialization',
      'unknown'
    ];
    for (const kind of kinds) {
      const content = describeFatalError(kind);
      expect(content.title).toMatch(/[؀-ۿ]/);
      expect(content.description).toMatch(/[؀-ۿ]/);
    }
  });
});
