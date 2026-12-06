/* IRON: update application files without clearing the training journal. */
(function (root) {
  'use strict';

  const DATA_KEY = 'iron-v1';
  const SNAPSHOT_KEY = 'iron-backup-before-update';
  const VERSION_PATTERN = /^(0|[1-9]\d{0,5})\.(0|[1-9]\d{0,5})\.(0|[1-9]\d{0,5})$/;
  const validVersion = value => typeof value === 'string' && VERSION_PATTERN.test(value);

  function compareVersions(a, b) {
    const left = a.split('.').map(Number), right = b.split('.').map(Number);
    for (let index = 0; index < 3; index++) {
      if (left[index] !== right[index]) return left[index] > right[index] ? 1 : -1;
    }
    return 0;
  }

  function hasVersionMeta(html, version) {
    const tags = String(html).match(/<meta\b[^>]*>/gi) || [];
    return tags.some(tag => {
      const attributes = {};
      for (const match of tag.matchAll(/(?:^|\s)(name|content)\s*=\s*(?:"([^"]*)"|'([^']*)')/gi)) {
        attributes[match[1].toLowerCase()] = match[2] ?? match[3];
      }
      return attributes.name === 'iron-version' && attributes.content === version;
    });
  }

  function create(options = {}) {
    const env = options.env || root;
    const currentVersion = validVersion(options.version) ? options.version : '0.0.0';
    const timeouts = { network: 8000, activation: 30000, rpc: 1200, poll: 200, ...(options.timeouts || {}) };
    const setTimer = (env.setTimeout || root.setTimeout).bind(env);
    const clearTimer = (env.clearTimeout || root.clearTimeout).bind(env);
    let sequence = 0, registrationPromise = null, checking = null, installing = null;
    let state = { status: 'current', version: currentVersion, message: 'IRON ' + currentVersion };

    function emit(next) {
      state = { ...next };
      try { options.onState?.({ ...state }); } catch (_) { /* A presentation error must not alter saved data. */ }
      return { ...state };
    }

    function address(file, parameter) {
      const URLClass = env.URL || root.URL;
      const url = new URLClass(file, env.location.href);
      if (!['https:', 'http:'].includes(url.protocol)) throw new Error('Открой IRON по его веб-адресу.');
      if (parameter) url.searchParams.set(parameter, Date.now().toString(36) + '-' + (++sequence));
      return url;
    }

    async function bounded(promise, duration, message) {
      let timer;
      try {
        return await Promise.race([promise, new Promise((_, reject) => {
          timer = setTimer(() => reject(new Error(message)), duration);
        })]);
      } finally { clearTimer(timer); }
    }

    async function readNetwork(file, parameter, type, message) {
      const controller = new (env.AbortController || root.AbortController)();
      let timeout;
      try {
        return await Promise.race([
          (async () => {
            const response = await env.fetch(address(file, parameter).href, {
              cache: 'no-store', credentials: 'same-origin', redirect: 'error', signal: controller.signal
            });
            if (!response.ok) throw new Error(message);
            const contentType = response.headers?.get?.('content-type') || '';
            if (type === 'html' && contentType && !/text\/html/i.test(contentType)) throw new Error(message);
            return type === 'json' ? await response.json() : await response.text();
          })(),
          new Promise((_, reject) => {
            timeout = setTimer(() => {
              controller.abort();
              reject(new Error(message));
            }, timeouts.network);
          })
        ]);
      } catch (_) {
        throw new Error(message);
      } finally {
        clearTimer(timeout);
      }
    }

    async function latestVersion() {
      const data = await readNetwork('./version.json', 'check', 'json',
        'Не удалось проверить версию. Подключись к интернету и попробуй ещё раз.');
      if (!data || !validVersion(data.version)) {
        throw new Error('Сервер пока не подтвердил новую версию. Попробуй обновить через минуту.');
      }
      return data.version;
    }

    function ensureRegistration() {
      if (registrationPromise) return registrationPromise;
      registrationPromise = (async () => {
        if (!env.navigator?.serviceWorker) throw new Error('Этот браузер не поддерживает обновление IRON. Открой приложение в Safari.');
        return await bounded(env.navigator.serviceWorker.register('./sw.js', { scope: './', updateViaCache: 'none' }),
          timeouts.network, 'Не удалось загрузить обновление. Проверь подключение к интернету.');
      })().catch(error => {
        registrationPromise = null;
        throw error;
      });
      return registrationPromise;
    }

    async function warm() {
      try { return await ensureRegistration(); } catch (_) { return null; }
    }

    function readWorkerVersion(worker, timeoutMs) {
      return new Promise(resolve => {
        let channel, timeout, finished = false;
        const finish = value => {
          if (finished) return;
          finished = true;
          clearTimer(timeout);
          try { channel?.port1.close(); channel?.port2.close(); } catch (_) { /* A transferred port can already be closed. */ }
          resolve(value);
        };
        try {
          const Channel = env.MessageChannel || root.MessageChannel;
          channel = new Channel();
          channel.port1.onmessage = event => {
            const data = event.data;
            finish(data?.type === 'IRON_VERSION' && validVersion(data.version) ? data.version : null);
          };
          channel.port1.onmessageerror = () => finish(null);
          channel.port1.start?.();
          timeout = setTimer(() => finish(null), timeoutMs);
          worker.postMessage({ type: 'IRON_GET_VERSION' }, [channel.port2]);
        } catch (_) { finish(null); }
      });
    }

    async function awaitActiveVersion(registration, expectedVersion) {
      const deadline = Date.now() + timeouts.activation;
      const nudged = new Set();
      while (Date.now() < deadline) {
        const waiting = registration.waiting;
        if (waiting && !nudged.has(waiting)) {
          nudged.add(waiting);
          try { waiting.postMessage({ type: 'SKIP_WAITING' }); } catch (_) { /* The next state check handles a replaced worker. */ }
        }
        const worker = registration.active;
        if (worker && worker.state === 'activated') {
          const actualVersion = await readWorkerVersion(worker, Math.max(1, Math.min(timeouts.rpc, deadline - Date.now())));
          if (actualVersion === expectedVersion && registration.active === worker && worker.state === 'activated') return;
        }
        if (registration.installing?.state === 'redundant') {
          throw new Error('Загрузка обновления прервалась. Данные тренировок сохранены. Попробуй ещё раз.');
        }
        await new Promise(resolve => setTimer(resolve, Math.min(timeouts.poll, Math.max(1, deadline - Date.now()))));
      }
      throw new Error('Обновление ещё не готово. Данные тренировок сохранены. Попробуй ещё раз через минуту.');
    }

    function snapshotData() {
      let storage, raw;
      try {
        storage = env.localStorage;
        raw = storage.getItem(DATA_KEY);
      } catch (_) {
        throw new Error('Не удалось открыть историю на этом устройстве. Обновление остановлено; данные не очищены.');
      }
      if (raw !== null) {
        let parsed;
        try { parsed = JSON.parse(raw); } catch (_) {
          throw new Error('Не удалось прочитать сохранённую базу. Сначала скачай её копию; исходные данные не изменены.');
        }
        if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed) ||
            (parsed.history !== undefined && !Array.isArray(parsed.history))) {
          throw new Error('Сохранённая база требует проверки. Сначала скачай её копию; исходные данные не изменены.');
        }
        try { storage.setItem(SNAPSHOT_KEY, raw); } catch (_) {
          throw new Error('Не удалось сделать копию перед обновлением. Скачай резервную копию и освободи место на устройстве.');
        }
      }
      return { storage, raw };
    }

    async function check() {
      if (installing) return { ...state };
      if (checking) return checking;
      checking = (async () => {
        emit({ status: 'checking', version: currentVersion, message: 'Проверяю версию IRON…' });
        try {
          const version = await latestVersion();
          if (installing) return { ...state };
          if (compareVersions(version, currentVersion) > 0) {
            return emit({ status: 'available', version, message: 'Доступно обновление IRON ' + version });
          }
          return emit({ status: 'current', version: currentVersion, message: 'Установлена версия IRON ' + currentVersion });
        } catch (error) {
          if (installing) return { ...state };
          emit({ status: 'error', version: currentVersion, message: error.message });
          return null;
        }
      })();
      try { return await checking; } finally { checking = null; }
    }

    async function install() {
      if (installing) return installing;
      installing = (async () => {
        try {
          // Explicit user action is required. A worker activation never reloads a page by itself.
          if (options.beforeReload && await options.beforeReload() === false) return false;
          const snapshot = snapshotData();
          emit({ status: 'installing', version: currentVersion, message: snapshot.raw === null ? 'Загружаю обновление…' : 'Копия сохранена. Загружаю обновление…' });
          const version = await latestVersion();
          if (compareVersions(version, currentVersion) < 0) {
            throw new Error('Сервер пока показывает прежнюю версию. Обновление остановлено; попробуй через минуту.');
          }
          const registration = await ensureRegistration();
          if (!registration.installing) await bounded(registration.update(), timeouts.network,
            'Не удалось загрузить обновление. Проверь подключение к интернету.');
          await awaitActiveVersion(registration, version);
          const html = await readNetwork('./index.html', 'iron-check', 'html',
            'Не удалось подтвердить загрузку приложения. История сохранена; попробуй обновить ещё раз.');
          if (!hasVersionMeta(html, version)) {
            throw new Error('Файлы новой версии ещё публикуются. История сохранена; попробуй через минуту.');
          }
          if (snapshot.storage.getItem(DATA_KEY) !== snapshot.raw) {
            throw new Error('История изменилась в другой вкладке. Обновление остановлено, чтобы сохранить последние записи. Закрой другую вкладку и повтори.');
          }
          const target = address('./');
          target.searchParams.set('v', version);
          target.searchParams.set('updated', '1');
          emit({ status: 'ready', version, message: 'IRON ' + version + ' готов. Открываю приложение…' });
          if (options.navigate) options.navigate(target.href);
          else env.location.replace(target.href);
          return true;
        } catch (error) {
          emit({ status: 'error', version: currentVersion, message: error.message || 'Обновление не завершено. Данные не очищены.' });
          return false;
        }
      })();
      try { return await installing; } finally { installing = null; }
    }

    return { check, install, warm, getState: () => ({ ...state }) };
  }

  root.IRON_UPDATES = { create };
})(typeof window !== 'undefined' ? window : globalThis);
