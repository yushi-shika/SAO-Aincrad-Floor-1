// Shared option parsing, digest URL, timeout/abort, and resume helpers for soundscape.js.
// Pure ES2021 with zero external dependencies so Node CPU tests can exercise every path.

export const DEFAULT_FETCH_TIMEOUT_MS = 20000;
export const DEFAULT_RESUME_TIMEOUT_MS = 4000;

export function isTextureLike(value) {
  return !!(value && typeof value === 'object' && (value.isTexture || 'image' in value));
}

export function parseSoundOptions(arg = null) {
  if (!arg || typeof arg !== 'object') {
    return {
      rainTex: null,
      onState: null,
      autoResume: true,
      fetchTimeoutMs: DEFAULT_FETCH_TIMEOUT_MS,
      resumeTimeoutMs: DEFAULT_RESUME_TIMEOUT_MS
    };
  }
  if (isTextureLike(arg)) {
    return {
      rainTex: arg,
      onState: null,
      autoResume: true,
      fetchTimeoutMs: DEFAULT_FETCH_TIMEOUT_MS,
      resumeTimeoutMs: DEFAULT_RESUME_TIMEOUT_MS
    };
  }
  const onState = typeof arg.onState === 'function' ? arg.onState : null;
  const fetchTimeoutMs = Number.isFinite(arg.fetchTimeoutMs) && arg.fetchTimeoutMs > 0
    ? arg.fetchTimeoutMs : DEFAULT_FETCH_TIMEOUT_MS;
  const resumeTimeoutMs = Number.isFinite(arg.resumeTimeoutMs) && arg.resumeTimeoutMs > 0
    ? arg.resumeTimeoutMs : DEFAULT_RESUME_TIMEOUT_MS;
  return {
    rainTex: isTextureLike(arg.rainTex) ? arg.rainTex : null,
    onState,
    // When the host supplies onState (e.g. walk.js), the host owns tab-return resume
    // via resumeSoundIfNeeded(), avoiding duplicate ctx.resume() calls on visibilitychange.
    autoResume: arg.autoResume !== undefined ? !!arg.autoResume : !onState,
    fetchTimeoutMs,
    resumeTimeoutMs
  };
}

export function resolveWetTexture(rainTex, view) {
  if (rainTex?.image?.data) return rainTex;
  const fromView = view?.uniforms?.rainTex?.value;
  return fromView?.image?.data ? fromView : null;
}

export function audioAssetUrl(name, digests) {
  const key = 'audio/' + name;
  const hash = digests && typeof digests[key] === 'string' ? digests[key] : '';
  return 'world/' + key + (hash ? '?v=' + encodeURIComponent(hash) : '');
}

export function makeAudioError(message, name) {
  try {
    return new DOMException(message, name);
  } catch {
    const err = new Error(message);
    err.name = name;
    return err;
  }
}

export function createTimedAbort(parentSignal, timeoutMs = DEFAULT_FETCH_TIMEOUT_MS) {
  const controller = new AbortController();
  let timedOut = false;
  let timer = 0;

  const onParentAbort = () => {
    if (!controller.signal.aborted) {
      controller.abort(parentSignal?.reason || makeAudioError('Audio load aborted', 'AbortError'));
    }
  };

  if (parentSignal?.aborted) {
    onParentAbort();
  } else {
    parentSignal?.addEventListener('abort', onParentAbort, { once: true });
    if (timeoutMs > 0) {
      timer = setTimeout(() => {
        timedOut = true;
        if (!controller.signal.aborted) {
          controller.abort(makeAudioError('Audio load timed out', 'TimeoutError'));
        }
      }, timeoutMs);
    }
  }

  function cleanup() {
    if (timer) {
      clearTimeout(timer);
      timer = 0;
    }
    parentSignal?.removeEventListener('abort', onParentAbort);
  }

  function abort(reason) {
    cleanup();
    if (!controller.signal.aborted) {
      controller.abort(reason || makeAudioError('Audio load aborted', 'AbortError'));
    }
  }

  return {
    signal: controller.signal,
    abort,
    cleanup,
    get timedOut() { return timedOut; }
  };
}

export function validateAudioResponse(response, name) {
  if (!response?.ok) throw Error('Audio ' + name + ' HTTP ' + (response?.status ?? 0));
  const ct = response.headers?.get?.('content-type') || '';
  if (/^\s*text\/html\b/i.test(ct)) throw Error('Audio ' + name + ' HTML response');
}

export function raceResume(ctx, timeoutMs = DEFAULT_RESUME_TIMEOUT_MS) {
  // Invoke ctx.resume() synchronously inside the caller turn to preserve gesture activation.
  const promise = Promise.resolve(ctx.resume());
  if (!(timeoutMs > 0)) return promise;
  return new Promise((resolve, reject) => {
    let settled = false;
    const timer = setTimeout(() => {
      if (settled) return;
      settled = true;
      reject(makeAudioError('Audio resume timed out', 'TimeoutError'));
    }, timeoutMs);
    promise.then(
      val => {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        resolve(val);
      },
      err => {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        reject(err);
      }
    );
  });
}

export function classifyAudioError(err) {
  const name = String(err?.name || '');
  const msg = String(err?.message || err || '');
  if (name === 'TimeoutError' || /timed out|timeout/i.test(msg)) return 'timeout';
  if (name === 'AbortError' || /aborted|cancelled/i.test(msg)) return 'abort';
  if (name === 'NotAllowedError' || /not running|notallowed|autoplay|gesture/i.test(msg)) return 'blocked';
  if (/Audio length|EncodingError|decode|empty/i.test(msg) || name === 'EncodingError') return 'decode';
  if (name === 'TypeError' || /HTTP\s*\d+|HTML response|fetch|network/i.test(msg)) return 'network';
  return 'unknown';
}
