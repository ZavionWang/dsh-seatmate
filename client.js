/**
 * Client 半边：Seatmate —— 右栏固定会话（pinned side session）。
 *
 * 结构：
 * 1. 入口按钮：注册到会话头部 utilities；点击打开右栏会话（若还没有固定会话则新建空白会话）。
 * 2. 右栏 Tab：稳定资源地址 dsh-resource://dsh-seatmate-side/current；资源提供者流式跟随当前
 *    state.companionId。切换固定的会话时同一个 Tab 原地换内容，不新增 Tab。
 * 3. 右栏顶部栏：任意普通会话的选择器（可固定任意主会话）、新建空白会话、跟随主会话开关。
 * 4. 跟随器：监听当前前台主会话；切主会话时把同一个稳定右栏 Tab 重新挂到新主会话的右栏。
 *
 * 说明：本文件是浏览器模块（window.__ModuleLoader__.load），不经过打包。
 */
window.__ModuleLoader__.load({
  id: 'dsh-seatmate',
  factory(require) {
    const React = require('react');
    const h = React.createElement;
    const { useSyncExternalStore } = React;

    const NS = 'dshSeatmate';
    const KIND = 'dsh-seatmate-side-session';
    const TAB_TYPE_ID = 'dsh-seatmate/companion';
    const PROTOCOL = 'dsh-seatmate-side';
    /** 稳定地址：所有主会话的右栏 Tab 共用它；固定会话改变时同一地址收到新的资源帧。 */
    const CURRENT_ADDRESS = `dsh-resource://${PROTOCOL}/current`;
    /** 以下是早期预发布版本（旧包名/旧协议）留下的标识：只用于升级迁移，不再用于新写入。 */
    const LEGACY_PROTOCOL = 'examkb-side';
    const LEGACY_ADDRESS_PREFIX = `dsh-resource://${LEGACY_PROTOCOL}/session/`;
    const LEGACY_CURRENT_ADDRESS = `dsh-resource://${LEGACY_PROTOCOL}/current`;
    const LEGACY_KINDS = ['exam-side-session', 'exam-kb-dsh/companion'];
    const LEGACY_STORAGE_KEY = 'exam-kb-dsh:companion:v1';
    const CREATE_ROUTE = '/api/dsh-seatmate/companion/create';
    const STORAGE_KEY = 'dsh-seatmate:companion:v1';
    const NEW_VALUE = '__new__';

    const zh = {
      button: 'Seatmate',
      buttonBusy: '打开中…',
      buttonTitle: '打开 Seatmate：可把任意会话固定在右栏，切换主会话时仍继续保留',
      buttonTitleError: 'Seatmate 打开失败：{message}',
      tabTitle: 'Seatmate',
      tabLoading: '正在打开 Seatmate…',
      tabFailed: '打不开这个 Seatmate 会话。',
      tabNoPinned: '还没有固定会话，请在 Seatmate 顶部的选择器里选择一个会话。',
      tabUnavailable: 'Seatmate 需要 DSH 的会话视图与右侧栏支持。',
      errNoMain: '当前没有主会话，无法打开 Seatmate。',
      errNoTransport: '页面没有可用的本地通信通道。',
      errCreate: '创建 Seatmate 会话失败：{message}',
      errOpen: '右栏已准备好接收会话，但打开动作没有生效，请再点一次。',
      errNotListed: '会话已创建，但没有出现在会话列表里；请稍后再试一次。',
      barErrorPrefix: '操作失败：',
      dismissError: '关闭错误提示',
      headerErrorShort: '打开失败',
      followOn: '换会话也带上',
      followOff: '换会话先不带',
      followSwitch: '打开：换到别的主会话时，Seatmate 会自动出现在它的右栏；关闭：只在已经打开 Seatmate 的主会话里保留，不再自动跟到新会话',
      currentSeatmate: '当前同桌',
      pinSelectLabel: '当前同桌：切换右栏固定的会话',
      pinSelectTitle: '选择要固定在右栏的会话；它会在所有主会话的右栏里保持固定',
      pinPlaceholder: '选择要固定在右栏的会话…',
      newBlank: '＋ 新建空白右栏会话',
      untitledSeatmate: '新同桌',
      sameAsMainTitle: '这个会话正在左侧主对话里显示',
      sameAsMainBody: '同一个会话只能有一个输入框；右侧不再重复挂载。请在左侧继续输入，或在上面「当前同桌」里换一个会话。',
    };
    const en = {
      button: 'Seatmate',
      buttonBusy: 'Opening…',
      buttonTitle: 'Open Seatmate: pin any session in the right sidebar and keep it while switching main sessions',
      buttonTitleError: 'Could not open Seatmate: {message}',
      tabTitle: 'Seatmate',
      tabLoading: 'Opening Seatmate…',
      tabFailed: 'This Seatmate session could not be opened.',
      tabNoPinned: 'Nothing is pinned yet. Choose a session in the picker at the top of Seatmate.',
      tabUnavailable: 'Seatmate needs the DSH conversation and right-sidebar plugins.',
      errNoMain: 'There is no main session on screen, so Seatmate cannot open.',
      errNoTransport: 'This page has no local transport available.',
      errCreate: 'Could not create the Seatmate session: {message}',
      errOpen: 'The right sidebar did not accept the session; please press the button again.',
      errNotListed: 'The session was created but has not appeared in the session list yet. Please try again shortly.',
      barErrorPrefix: 'Action failed: ',
      dismissError: 'Dismiss error',
      headerErrorShort: 'Open failed',
      followOn: 'Bring along',
      followOff: 'Stay put',
      followSwitch: 'On: Seatmate opens in the right sidebar of any main session you switch to. Off: it stays only in the main sessions where Seatmate is already open.',
      currentSeatmate: 'Current seatmate',
      pinSelectLabel: 'Current seatmate: change the session pinned in the right sidebar',
      pinSelectTitle: 'Choose a session to pin in the right sidebar; it stays pinned across all main sessions',
      pinPlaceholder: 'Choose a session to pin…',
      newBlank: '＋ New blank side session',
      untitledSeatmate: 'New seatmate',
      sameAsMainTitle: 'This session is already open in the main conversation',
      sameAsMainBody: 'A session can only have one composer; Seatmate leaves the right-hand view unmounted here. Continue typing on the left, or choose another session in Current seatmate above.',
    };

    const CSS = [
      '.ekb-btn{display:inline-flex;align-items:center;gap:6px;height:28px;padding:0 10px;border:1px solid var(--dsw-alias-border-l3);border-radius:999px;background:var(--dsw-alias-button-floating-fill);color:var(--dsw-alias-label-primary);font:var(--dsw-font-xs-13);line-height:1;cursor:pointer;white-space:nowrap;flex:none}',
      '.ekb-btn:focus-visible{outline:2px solid var(--dsw-alias-label-primary);outline-offset:1px}',
      '.ekb-btn:disabled{opacity:.6;cursor:default}',
      '@media (hover:hover){.ekb-btn:not(:disabled):hover{background:var(--dsw-alias-button-floating-hover)}}',
      '.ekb-dot{width:6px;height:6px;border-radius:50%;background:var(--dsw-alias-label-secondary);opacity:.55;flex:none}',
      '.ekb-btn[data-open="true"] .ekb-dot{background:var(--dsw-alias-label-primary);opacity:.95}',
      '.ekb-icon{width:14px;height:14px;display:block;flex:none}',
      '.ekb-root{width:100%;min-width:0;height:100%;min-height:0;display:flex;flex-direction:column;overflow:hidden}',
      '.ekb-bar{display:flex;align-items:center;gap:6px;flex:none;min-width:0;padding:5px 8px;border-bottom:1px solid var(--dsw-alias-border-l3)}',
      '.ekb-pin-label{flex:none;padding-left:2px;font:var(--dsw-font-xs-13);line-height:18px;color:var(--dsw-alias-label-secondary);white-space:nowrap}',
      '.ekb-pin{flex:1 1 auto;min-width:0;max-width:100%;height:26px;padding:0 4px;border:1px solid transparent;border-radius:6px;background:transparent;color:var(--dsw-alias-label-primary);font:var(--dsw-font-xs-13);line-height:18px;cursor:pointer}',
      '.ekb-pin:focus-visible{outline:2px solid var(--dsw-alias-label-primary);outline-offset:1px}',
      '.ekb-pin:disabled{opacity:.6;cursor:default}',
      '@media (hover:hover){.ekb-pin:not(:disabled):hover{background:var(--dsw-alias-interactive-bg-hover)}}',
      '.ekb-tab-title{display:inline-flex;align-items:center;gap:5px;min-width:0;color:inherit;font:inherit;line-height:inherit}',
      '.ekb-tab-icon{width:15px;height:15px;display:block;flex:none}',
      '.ekb-tab-label{white-space:nowrap}',
      '.ekb-switch{display:inline-flex;align-items:center;gap:6px;flex:none;padding:2px 5px;border:0;border-radius:6px;background:transparent;color:var(--dsw-alias-label-secondary);font:var(--dsw-font-xs-13);line-height:18px;cursor:pointer;white-space:nowrap}',
      '.ekb-switch:focus-visible{outline:2px solid var(--dsw-alias-label-primary);outline-offset:1px}',
      '@media (hover:hover){.ekb-switch:hover{background:var(--dsw-alias-interactive-bg-hover);color:var(--dsw-alias-label-primary)}}',
      '.ekb-track{position:relative;display:inline-block;width:24px;height:14px;border-radius:999px;border:1px solid var(--dsw-alias-border-l3);box-sizing:border-box;transition:background .12s,border-color .12s}',
      '.ekb-knob{position:absolute;top:2px;left:2px;width:8px;height:8px;border-radius:50%;background:var(--dsw-alias-label-secondary);transition:left .12s,background .12s}',
      '.ekb-switch[aria-checked="true"]{color:var(--dsw-alias-label-primary)}',
      '.ekb-switch[aria-checked="true"] .ekb-track{background:var(--dsw-alias-label-primary);border-color:var(--dsw-alias-label-primary)}',
      '.ekb-switch[aria-checked="true"] .ekb-knob{left:12px;background:var(--dsw-alias-button-floating-fill)}',
      '.ekb-chat{flex:1;min-height:0;min-width:0;display:flex;flex-direction:column;overflow:hidden}',
      '.ekb-same{display:flex;align-items:flex-start;gap:10px;max-width:390px;margin:0 auto;padding:24px 20px;color:var(--dsw-alias-label-secondary)}',
      '.ekb-same-icon{display:inline-flex;align-items:center;justify-content:center;width:36px;height:36px;flex:none;border-radius:10px;background:var(--dsw-alias-interactive-bg-hover);color:var(--dsw-alias-label-primary)}',
      '.ekb-same-copy{min-width:0}',
      '.ekb-same-title{font:var(--dsw-font-xs-13);font-weight:600;line-height:1.5;color:var(--dsw-alias-label-primary);margin-bottom:4px}',
      '.ekb-same-body{font:var(--dsw-font-xs-13);line-height:1.6;word-break:break-word}',
      '.ekb-note{padding:18px 20px;font:var(--dsw-font-xs-13);line-height:1.55;color:var(--dsw-alias-label-secondary)}',
      '.ekb-note[data-tone="error"]{color:var(--dsw-alias-state-error-primary)}',
      '.ekb-error{display:flex;align-items:flex-start;gap:6px;flex:none;padding:6px 10px;border-bottom:1px solid var(--dsw-alias-border-l3);font:var(--dsw-font-xs-13);line-height:18px;color:var(--dsw-alias-state-error-primary)}',
      '.ekb-error-text{flex:1 1 auto;min-width:0;word-break:break-word}',
      '.ekb-error-dismiss{flex:none;border:0;background:transparent;color:inherit;font:inherit;line-height:18px;cursor:pointer;padding:0 4px;border-radius:4px}',
      '.ekb-error-dismiss:focus-visible{outline:2px solid var(--dsw-alias-label-primary);outline-offset:1px}',
      '.ekb-header-error{font:var(--dsw-font-xs-13);line-height:18px;color:var(--dsw-alias-state-error-primary);white-space:nowrap;margin-left:2px;align-self:center}',
    ].join('');

    /** 局部样式：随组件渲染，组件卸载即移除；不往 document.head/body 追加。 */
    function styleTag() {
      return h('style', { key: 'dsh-seatmate-style' }, CSS);
    }

    /** 极小的可订阅 UI 状态（按钮/工具栏的忙碌、错误、选项、已打开状态）。 */
    const uiStore = (() => {
      let snapshot = {
        ready: false,
        busy: false,
        error: null,
        companionId: null,
        pinnedTitle: '',
        sessionOptions: [],
        follow: true,
        tabOpen: false,
      };
      const listeners = new Set();
      return {
        getSnapshot: () => snapshot,
        subscribe: (listener) => {
          listeners.add(listener);
          return () => { listeners.delete(listener); };
        },
        set(patch) {
          const next = { ...snapshot, ...patch };
          let changed = false;
          for (const key of Object.keys(patch)) {
            if (!Object.is(snapshot[key], next[key])) { changed = true; break; }
          }
          if (!changed) return;
          snapshot = next;
          for (const listener of [...listeners]) listener();
        },
      };
    })();

    /** 旧版地址（dsh-resource://examkb-side/session/<id>）解析；新代码只把它用于旧 Tab 恢复/清理。 */
    function legacySessionIdOf(address) {
      if (typeof address !== 'string' || !address.startsWith(LEGACY_ADDRESS_PREFIX)) return undefined;
      const tail = address.slice(LEGACY_ADDRESS_PREFIX.length);
      if (tail === '' || /[/?#]/u.test(tail)) return undefined;
      try {
        const decoded = decodeURIComponent(tail);
        return decoded === '' ? undefined : decoded;
      } catch {
        return undefined;
      }
    }

    function sleep(ms) {
      return new Promise((resolve) => setTimeout(resolve, ms));
    }

    function messageOf(error) {
      if (error && typeof error.message === 'string' && error.message !== '') return error.message;
      return String(error);
    }

    /** 读持久化的小状态：优先新 key；没有时读取旧预发布版本的 key 供一次性迁移。 */
    function readPersisted() {
      for (const key of [STORAGE_KEY, LEGACY_STORAGE_KEY]) {
        try {
          const raw = globalThis.localStorage?.getItem(key);
          if (raw === null || raw === undefined) continue;
          const parsed = JSON.parse(raw);
          if (typeof parsed === 'object' && parsed !== null) {
            return { value: parsed, legacyKey: key === LEGACY_STORAGE_KEY ? key : null };
          }
        } catch {
          /* 读不懂的值跳过，继续尝试下一个 key */
        }
      }
      return { value: {}, legacyKey: null };
    }

    /** 安装入口：在拿到所需服务后运行。 */
    function activate(ctx) {
      ctx.effect(() => ctx.locale.register(NS, { zh, en }), 'dsh-seatmate: 文案');
      const t = ctx.locale.bind(NS);

      ctx.inject(['slots', 'resources', 'sidebarRight', 'sidebarRightTabs', 'sessions', 'uiConversation'], (scope) => {
        const { sidebarRight, sidebarRightTabs, sessions, resources, slots } = scope;

        const state = {
          /** 固定在右栏的会话 id（可以是任意普通 DSH 会话，不限插件自建） */
          companionId: null,
          follow: true,
          closedMainIds: new Set(),
        };

        /** 资源提供者监听此集合：pinned 会话变化时让右栏用新引用原地更新。 */
        const pinListeners = new Set();
        /** 插件主动关闭旧标题 Tab 时，暂时跳过“用户手动关闭”的抑制记录。 */
        const selfClosedKeys = new Set();
        function notifyPinChanged() {
          for (const listener of [...pinListeners]) {
            try { listener(); } catch { /* 单个监听器出错不影响其他 */ }
          }
        }

        const stored = readPersisted();
        const persisted = stored.value;
        let legacyStorageKey = stored.legacyKey;
        if (typeof persisted.companionId === 'string' && persisted.companionId !== '') state.companionId = persisted.companionId;
        if (persisted.follow === false) state.follow = false;
        if (Array.isArray(persisted.closedMainIds)) {
          for (const id of persisted.closedMainIds) if (typeof id === 'string' && id !== '') state.closedMainIds.add(id);
        }
        uiStore.set({ ready: false, companionId: state.companionId, follow: state.follow });

        function persist() {
          try {
            globalThis.localStorage?.setItem(STORAGE_KEY, JSON.stringify({
              v: 1,
              companionId: state.companionId,
              follow: state.follow,
              closedMainIds: [...state.closedMainIds],
            }));
            if (legacyStorageKey !== null) {
              try { globalThis.localStorage?.removeItem(legacyStorageKey); } catch { /* 旧 key 清不掉也不影响新 key */ }
              legacyStorageKey = null;
            }
          } catch {
            /* 存不了 localStorage 时仍可在本次页面生命周期里工作 */
          }
        }

        // 旧预发布版本的持久化状态迁到新 key 后，才移除旧 key（写入失败则保留旧数据）。
        if (legacyStorageKey !== null) persist();

        function listed(sessionId) {
          if (typeof sessionId !== 'string' || sessionId === '') return false;
          try {
            return Boolean(sessions.list.getSnapshot().byId?.[sessionId]);
          } catch {
            return false;
          }
        }

        async function waitListed(sessionId, attempts, delay = 100) {
          for (let i = 0; i < attempts; i += 1) {
            if (listed(sessionId)) return true;
            await sleep(delay);
          }
          return listed(sessionId);
        }

        function titleOf(summary, fallbackId) {
          if (summary && typeof summary === 'object') {
            if (summary.blank === true) return t('untitledSeatmate');
            if (typeof summary.displayTitle === 'string' && summary.displayTitle !== '') return summary.displayTitle;
            if (typeof summary.title === 'string' && summary.title !== '') return summary.title;
          }
          return fallbackId;
        }

        /** 可以作为右栏固定会话的选项：普通会话（排除 subagent / side / external）。 */
        function eligibleSessions() {
          let byId;
          try { byId = sessions.list.getSnapshot().byId ?? {}; } catch { return []; }
          const blocked = new Set(['subagent', 'side', 'external']);
          return Object.values(byId)
            .filter((summary) => summary && typeof summary.id === 'string' && summary.id !== ''
              && !blocked.has(summary.origin))
            .map((summary) => ({
              id: summary.id,
              title: titleOf(summary, summary.id),
              updatedAt: typeof summary.updatedAt === 'number' ? summary.updatedAt : 0,
            }))
            .sort((a, b) => (b.updatedAt - a.updatedAt) || a.title.localeCompare(b.title));
        }

        /** 当前前台主会话的右栏是否有我们的稳定地址 Tab。 */
        function hasOurTab(mainId) {
          if (typeof mainId !== 'string' || mainId === '') return false;
          return sidebarRight.openTabs.getSnapshot().some((tab) =>
            tab.sessionId === mainId && tab.kind === KIND && tab.contentId === CURRENT_ADDRESS);
        }

        function tabIdOf(tab) {
          return tab && (tab.tabId ?? tab.id);
        }

        /** 旧包名/旧协议/旧 kind 的右栏 Tab 只用于升级清理，不再新建。 */
        function isLegacySeatmateTab(tab) {
          if (!tab || typeof tab !== 'object') return false;
          if (tab.kind === KIND && tab.contentId === CURRENT_ADDRESS) return false;
          return LEGACY_KINDS.includes(tab.kind)
            || tab.contentId === LEGACY_CURRENT_ADDRESS
            || legacySessionIdOf(tab.contentId) !== undefined;
        }

        function legacyTabsOf(mainId) {
          return sidebarRight.openTabs.getSnapshot().filter((tab) =>
            tab.sessionId === mainId && isLegacySeatmateTab(tab));
        }

        function closeTab(mainId, tab) {
          const tabId = tabIdOf(tab);
          if (tabId === undefined || tabId === null || typeof sidebarRight.closeIn !== 'function') return false;
          try {
            sidebarRight.closeIn(mainId, tabId);
            return true;
          } catch {
            return false; // 未 adopt 时等下一次挂载/重试
          }
        }

        function closeLegacyTabs(mainId) {
          for (const tab of legacyTabsOf(mainId)) closeTab(mainId, tab);
        }

        /** 当前右栏列表里可见的旧版 Tab：不参与“用户手动关闭”的抑制记录。 */
        function closeAllLegacyTabs() {
          for (const tab of sidebarRight.openTabs.getSnapshot()) {
            if (isLegacySeatmateTab(tab)) closeTab(tab.sessionId, tab);
          }
        }

        /**
         * 显示名从「右栏会话」改为 Seatmate 后，老用户已打开的稳定 Tab 仍缓存旧标题。
         * 若当前主会话的右栏 store 已 adopt 且能读到 TabRecord.title，原地关掉旧标题 Tab，
         * 让紧随其后的 openResourceIn 用新标题重新创建（不记为用户手动关闭）。
         */
        function migrateStaleTitleTabs(mainId) {
          if (typeof mainId !== 'string' || mainId === '' || typeof sidebarRight.tabsIn !== 'function') return;
          let tabs;
          try { tabs = sidebarRight.tabsIn(mainId); } catch { return; }
          if (!Array.isArray(tabs)) return;
          const wanted = t('tabTitle');
          for (const tab of tabs) {
            if (!tab || tab.kind !== KIND || tab.contentId !== CURRENT_ADDRESS) continue;
            if (typeof tab.title !== 'string' || tab.title === wanted) continue;
            const tabId = tab.id ?? tab.tabId;
            if (tabId === undefined || tabId === null) continue;
            const key = `${mainId}\u0000${CURRENT_ADDRESS}`;
            selfClosedKeys.add(key);
            try { sidebarRight.closeIn(mainId, tabId); } catch { selfClosedKeys.delete(key); }
          }
        }

        function refreshUi(extra = {}) {
          const mainId = sidebarRight.mounted.getSnapshot();
          const options = eligibleSessions();
          let pinnedTitle = '';
          if (typeof state.companionId === 'string' && state.companionId !== '') {
            let summary;
            try { summary = sessions.list.getSnapshot().byId?.[state.companionId]; } catch { summary = undefined; }
            pinnedTitle = titleOf(summary, state.companionId);
          }
          uiStore.set({
            companionId: state.companionId,
            pinnedTitle,
            sessionOptions: options,
            follow: state.follow,
            tabOpen: hasOurTab(mainId),
            ...extra,
          });
        }

        /** 通过共享 /api Fetch 通道让 Host 创建一个普通空会话。 */
        async function requestCreate(mainSessionId) {
          const transport = globalThis.__DSH_TRANSPORT__;
          const send = typeof transport?.fetch === 'function'
            ? (input, init) => transport.fetch(input, init)
            : (typeof globalThis.fetch === 'function' ? globalThis.fetch.bind(globalThis) : undefined);
          if (send === undefined) throw new Error(t('errNoTransport'));
          let response;
          try {
            response = await send(CREATE_ROUTE, {
              method: 'POST',
              headers: { 'content-type': 'application/json' },
              body: JSON.stringify({ mainSessionId: mainSessionId ?? null }),
            });
          } catch (failure) {
            throw new Error(messageOf(failure));
          }
          let payload;
          try { payload = await response.json(); } catch { payload = undefined; }
          if (!response.ok || typeof payload?.sessionId !== 'string' || payload.sessionId === '') {
            throw new Error(payload?.error || `HTTP ${response.status}`);
          }
          return payload.sessionId;
        }

        let disposed = false;

        // ---------- 3. 跟随器 ----------

        let retryTimer = null;
        let retryMain = null;
        let retryCount = 0;
        let reconciling = false;

        /** 安排一次跟随检查（合并短时间内的多个触发）。 */
        function scheduleReconcile(delay = 0) {
          if (disposed || retryTimer !== null) return;
          retryTimer = setTimeout(() => {
            retryTimer = null;
            void reconcileFollow();
          }, delay);
        }

        /**
         * 确保当前前台主会话的右栏里有我们的稳定 Tab。
         * - follow=false / 没有可用的固定会话 / 当前主会话被用户手动关闭过 → 不弹。
         * - 已有这个 Tab → 不动（切换固定会话时资源流会原地更新内容）。
         * - 否则在新主会话的右栏打开稳定地址（同一事务会展开右栏）。
         */
        async function reconcileFollow() {
          if (disposed || reconciling) return;
          const mainId = sidebarRight.mounted.getSnapshot();
          if (typeof mainId !== 'string' || mainId === '') return;
          if (!state.follow || typeof state.companionId !== 'string' || state.companionId === '') return;
          if (state.closedMainIds.has(mainId)) return;
          if (!listed(state.companionId)) return;
          closeLegacyTabs(mainId);
          migrateStaleTitleTabs(mainId);
          if (hasOurTab(mainId)) {
            retryCount = 0;
            refreshUi();
            return;
          }
          if (retryMain !== mainId) {
            retryMain = mainId;
            retryCount = 0;
          }
          if (retryCount >= 30) return;
          reconciling = true;
          try {
            sidebarRight.openResourceIn(mainId, CURRENT_ADDRESS, { kind: KIND });
          } catch (failure) {
            console.warn('[dsh-seatmate] follow openResourceIn failed', failure);
          } finally {
            reconciling = false;
          }
          if (disposed) return;
          if (hasOurTab(mainId)) {
            retryCount = 0;
            refreshUi();
          } else {
            retryCount += 1;
            scheduleReconcile(60);
          }
        }

        // ---------- 1. 入口按钮 / 会话切换动作 ----------

        /** 新建一个插件自有的空白会话并把它设为右栏固定会话。 */
        async function createAndPinBlank(mainId) {
          const id = await requestCreate(mainId);
          if (disposed) return null;
          const becameListed = await waitListed(id, 30);
          if (disposed) return null;
          if (!becameListed) throw new Error(t('errNotListed'));
          state.companionId = id;
          persist();
          notifyPinChanged();
          return id;
        }

        async function openCompanionFromButton() {
          if (uiStore.getSnapshot().busy) return;
          const mainId = sidebarRight.mounted.getSnapshot();
          if (typeof mainId !== 'string' || mainId === '') {
            uiStore.set({ error: t('errNoMain') });
            return;
          }
          uiStore.set({ busy: true, error: null });
          try {
            let id = state.companionId;
            // 先短暂等列表加载（页面刷新期间旧 id 可能暂时还没列出来）。
            if (typeof id === 'string' && id !== '' && !listed(id)) await waitListed(id, 5);
            if (typeof id !== 'string' || id === '' || !listed(id)) {
              id = await createAndPinBlank(mainId);
              if (disposed || id === null) return;
            }
            // 用户明确点按钮 = 解除该主会话的“手动关闭”状态。
            if (state.closedMainIds.delete(mainId)) persist();
            migrateStaleTitleTabs(mainId);

            let opened = hasOurTab(mainId);
            for (let attempt = 0; attempt < 30 && !opened; attempt += 1) {
              if (sidebarRight.mounted.getSnapshot() !== mainId) break;
              closeLegacyTabs(mainId);
              migrateStaleTitleTabs(mainId);
              try {
                sidebarRight.openResourceIn(mainId, CURRENT_ADDRESS, { kind: KIND });
              } catch (failure) {
                console.warn('[dsh-seatmate] button openResourceIn failed', failure);
              }
              await sleep(50);
              opened = hasOurTab(mainId);
            }
            if (!opened) throw new Error(t('errOpen'));
            retryMain = null;
            retryCount = 0;
            refreshUi({ busy: false, error: null });
          } catch (failure) {
            const raw = messageOf(failure);
            uiStore.set({ busy: false, error: raw });
            console.warn('[dsh-seatmate] open companion failed', failure);
          }
        }

        /** 把右栏固定到任意一个已存在的普通会话（同一个稳定 Tab 原地换内容）。 */
        function setPinnedSession(nextId) {
          if (typeof nextId !== 'string' || nextId === '' || nextId === state.companionId) return;
          if (!listed(nextId)) return;
          state.companionId = nextId;
          const mainId = sidebarRight.mounted.getSnapshot();
          if (typeof mainId === 'string' && state.closedMainIds.delete(mainId)) { /* 记录在 persist 中 */ }
          persist();
          notifyPinChanged();
          refreshUi({ error: null });
          retryMain = null;
          retryCount = 0;
          scheduleReconcile(0);
        }

        /** 顶部选择器选“新建空白右栏会话”。 */
        async function createBlankFromBar() {
          if (uiStore.getSnapshot().busy) return;
          const mainId = sidebarRight.mounted.getSnapshot();
          if (typeof mainId !== 'string' || mainId === '') {
            uiStore.set({ error: t('errNoMain') });
            return;
          }
          uiStore.set({ busy: true, error: null });
          try {
            const id = await createAndPinBlank(mainId);
            if (disposed || id === null) return;
            if (state.closedMainIds.delete(mainId)) persist();
            refreshUi({ busy: false, error: null });
            // 选择器只存在于右栏 Tab 里；正常情况下 Tab 已经打开，资源流会原地切到新会话。
            // 如果 Tab 刚好被关掉，走正常的跟随/打开逻辑。
            retryMain = null;
            retryCount = 0;
            scheduleReconcile(0);
            if (!hasOurTab(mainId) && sidebarRight.mounted.getSnapshot() === mainId) {
              try { sidebarRight.openResourceIn(mainId, CURRENT_ADDRESS, { kind: KIND }); } catch { /* follow retry will handle */ }
            }
          } catch (failure) {
            uiStore.set({ busy: false, error: messageOf(failure) });
            console.warn('[dsh-seatmate] create pinned blank failed', failure);
          }
        }

        /** 会话头部按钮：紧凑胶囊 + 小圆点；忙碌/已打开有状态反馈。 */
        function HeaderButton(props) {
          const snap = useSyncExternalStore(uiStore.subscribe, uiStore.getSnapshot, uiStore.getSnapshot);
          const title = snap.error
            ? t('buttonTitleError').replace('{message}', snap.error)
            : t('buttonTitle');
          const label = snap.busy ? t('buttonBusy') : t('button');
          return h(React.Fragment, null,
            styleTag(),
            h('button', {
              type: 'button',
              className: 'ekb-btn',
              'data-dsh-seatmate-open': '',
              'data-open': snap.tabOpen ? 'true' : 'false',
              'aria-busy': snap.busy ? 'true' : 'false',
              'aria-label': label,
              title,
              disabled: snap.busy,
              onClick: () => { props.onOpen?.(); },
            },
              h('svg', { className: 'ekb-icon', viewBox: '0 0 16 16', fill: 'none', 'aria-hidden': 'true' },
                h('rect', { x: 1.5, y: 2.5, width: 13, height: 11, rx: 2.2, stroke: 'currentColor', strokeWidth: 1.3 }),
                h('path', { d: 'M9.2 3v10', stroke: 'currentColor', strokeWidth: 1.3 }),
                h('path', { d: 'M4 6h2.8M4 8.4h2.8', stroke: 'currentColor', strokeWidth: 1.3, strokeLinecap: 'round' }),
              ),
              h('span', { className: 'ekb-dot', 'aria-hidden': 'true' }),
            h('span', null, label),
            ),
            snap.error && snap.tabOpen !== true
              ? h('span', { className: 'ekb-header-error', role: 'alert', title: snap.error }, t('headerErrorShort'))
              : null,
          );
        }

        function setFollow(next) {
          state.follow = next === true;
          persist();
          if (state.follow) {
            const current = sidebarRight.mounted.getSnapshot();
            if (typeof current === 'string' && state.closedMainIds.delete(current)) persist();
            retryMain = null;
            retryCount = 0;
            scheduleReconcile(0);
          }
          refreshUi();
        }

        /** 右栏顶部栏：会话选择器（任意普通会话 / 新建空白）+ 跟随主会话开关。 */
        function FollowBar() {
          const snap = useSyncExternalStore(uiStore.subscribe, uiStore.getSnapshot, uiStore.getSnapshot);
          const options = Array.isArray(snap.sessionOptions) ? snap.sessionOptions : [];
          const pinnedId = typeof snap.companionId === 'string' ? snap.companionId : '';
          const pinnedInOptions = pinnedId !== '' && options.some((option) => option.id === pinnedId);
          return h(React.Fragment, null,
            h('div', { className: 'ekb-bar', 'data-dsh-seatmate-bar': '' },
              h('span', { className: 'ekb-pin-label', 'aria-hidden': 'true' }, t('currentSeatmate')),
              h('select', {
                className: 'ekb-pin',
                'data-dsh-seatmate-pin': '',
                'aria-label': t('pinSelectLabel'),
                title: t('pinSelectTitle'),
                value: pinnedId,
                disabled: snap.busy,
                onChange: (event) => {
                  const value = event?.target?.value;
                  if (value === NEW_VALUE) { void createBlankFromBar(); return; }
                  setPinnedSession(value);
                },
              },
                pinnedId === '' ? h('option', { value: '', disabled: true }, t('pinPlaceholder')) : null,
                pinnedId !== '' && !pinnedInOptions
                  ? h('option', { value: pinnedId }, snap.pinnedTitle || pinnedId)
                  : null,
                options.map((option) => h('option', { key: option.id, value: option.id }, option.title)),
                h('option', { value: NEW_VALUE }, t('newBlank')),
              ),
              h('button', {
                type: 'button',
                className: 'ekb-switch',
                role: 'switch',
                'aria-checked': snap.follow ? 'true' : 'false',
                title: t('followSwitch'),
                'data-dsh-seatmate-follow': '',
                onClick: () => { setFollow(!state.follow); },
              },
                h('span', { className: 'ekb-track', 'aria-hidden': 'true' },
                  h('span', { className: 'ekb-knob' })),
                h('span', null, snap.follow ? t('followOn') : t('followOff'))),
            ),
            snap.error
              ? h('div', { className: 'ekb-error', role: 'alert', 'aria-live': 'assertive', 'data-dsh-seatmate-error': '' },
                h('span', { className: 'ekb-error-text' }, t('barErrorPrefix') + snap.error),
                h('button', {
                  type: 'button',
                  className: 'ekb-error-dismiss',
                  'aria-label': t('dismissError'),
                  title: t('dismissError'),
                  onClick: () => { uiStore.set({ error: null }); },
                }, '×'))
              : null);
        }

        // ---------- 2. 右栏资源与 Tab（稳定地址 + 流式更新） ----------

        const provider = {
          protocol: PROTOCOL,
          async *open(resourceAddress, { signal }) {
            // 旧版按会话编码的地址：仍可恢复旧 Tab；新的打开一律用 CURRENT_ADDRESS。
            if (resourceAddress !== CURRENT_ADDRESS) {
              const legacyId = legacySessionIdOf(resourceAddress);
              if (legacyId === undefined) {
                yield { ok: false, error: new Error(`dsh-seatmate: 不是右栏会话地址: ${resourceAddress}`) };
                return;
              }
              let legacyReference;
              try {
                legacyReference = sessions.retain(legacyId, { source: 'dshSeatmate', facets: { conversation: true }, signal });
                await legacyReference.ready;
                if (signal.aborted) return;
                yield { ok: true, value: { reference: legacyReference, sessionId: legacyId } };
                await waitForAbort(signal);
              } catch (failure) {
                yield { ok: false, error: failure };
              } finally {
                try { legacyReference?.release?.(); } catch { /* 忽略释放错误 */ }
              }
              return;
            }

            let wake = null;
            let changed = false;
            const onChange = () => {
              changed = true;
              if (wake !== null) { const resolve = wake; wake = null; resolve(); }
            };
            const onAbort = () => {
              if (wake !== null) { const resolve = wake; wake = null; resolve(); }
            };
            pinListeners.add(onChange);
            signal.addEventListener('abort', onAbort, { once: true });

            function waitChange() {
              if (changed) { changed = false; return Promise.resolve(); }
              if (signal.aborted) return Promise.resolve();
              return new Promise((resolve) => { wake = resolve; });
            }

            let currentId;
            let reference;
            let lastFailureId;
            const retired = new Set();
            function releaseRetired() {
              for (const old of [...retired]) {
                retired.delete(old);
                try { old?.release?.(); } catch { /* ignore */ }
              }
            }
            try {
              while (!signal.aborted) {
                const id = state.companionId;
                if (typeof id !== 'string' || id === '') {
                  if (lastFailureId !== '') {
                    lastFailureId = '';
                    const error = new Error(t('tabNoPinned'));
                    error.code = 'dsh-seatmate/no-pinned';
                    yield { ok: false, error };
                  }
                  await waitChange();
                  continue;
                }
                if (currentId !== id) {
                  currentId = id;
                  let nextReference;
                  try {
                    nextReference = sessions.retain(id, { source: 'dshSeatmate', facets: { conversation: true }, signal });
                    await nextReference.ready;
                    if (signal.aborted) {
                      try { nextReference.release(); } catch { /* ignore */ }
                      break;
                    }
                    if (state.companionId !== id) {
                      try { nextReference.release(); } catch { /* ignore */ }
                      currentId = undefined;
                      continue;
                    }
                    const previous = reference;
                    reference = nextReference;
                    // 旧引用先挂到 retired：即使消费者在下面 yield 处立即取消/return，
                    // finally 的 releaseRetired() 也会释放它，避免泄漏。
                    if (previous) retired.add(previous);
                    lastFailureId = undefined;
                    yield { ok: true, value: { reference: nextReference, sessionId: id } };
                    releaseRetired();
                  } catch (failure) {
                    try { nextReference?.release?.(); } catch { /* ignore */ }
                    if (signal.aborted) break;
                    // 失败时界面即将进入错误态：旧引用也释放，不长期占用旧会话连接。
                    const old = reference;
                    reference = undefined;
                    if (old) retired.add(old);
                    releaseRetired();
                    currentId = undefined; // 下一次 pin 变化或列表更新（notifyPinChanged）时可以重试
                    if (state.companionId === id && lastFailureId !== id) {
                      lastFailureId = id;
                      yield { ok: false, error: failure };
                    }
                  }
                }
                await waitChange();
              }
            } finally {
              pinListeners.delete(onChange);
              signal.removeEventListener('abort', onAbort);
              releaseRetired();
              try { reference?.release?.(); } catch { /* ignore */ }
            }
          },
        };

        /** 简单等待 aborted 的 Promise（旧版地址分支用）。 */
        function waitForAbort(signal) {
          return new Promise((resolve) => {
            if (signal.aborted) resolve();
            else signal.addEventListener('abort', resolve, { once: true });
          });
        }

        /** 让 embedded conversation 渲染标准 Chat 视图。 */
        function CompanionView(props) {
          return props.renderSlot('conversation.session', { view: 'chat' });
        }

        /**
         * Seatmate 的小座椅图形：24×24、单色 currentColor、线条 1.8。
         * 同时用于右栏页签标题（15px）与 Tab 类型的 icon（guide 条目）。
         */
        function SeatmateChairGlyph(props) {
          const size = typeof props?.size === 'number' ? props.size : 15;
          return h('svg', {
            className: props?.className,
            width: size,
            height: size,
            viewBox: '0 0 24 24',
            fill: 'none',
            stroke: 'currentColor',
            strokeWidth: 1.8,
            strokeLinecap: 'round',
            strokeLinejoin: 'round',
            'aria-hidden': 'true',
            focusable: 'false',
          },
            h('path', { d: 'M7.2 11.4V6.7A3.2 3.2 0 0 1 10.4 3.5h3.2a3.2 3.2 0 0 1 3.2 3.2v4.7' }),
            h('rect', { x: 4.7, y: 10.8, width: 14.6, height: 5.2, rx: 2.4 }),
            h('path', { d: 'M7.2 16v3.4M16.8 16v3.4' }));
        }

        /** 右栏页签标题：小座椅 + Seatmate（DSH 的 sidebar.right.pane.tab.title 槽）。 */
        function SeatmateTabTitle() {
          return h(React.Fragment, null,
            styleTag(),
            h('span', { className: 'ekb-tab-title', 'data-dsh-seatmate-tab-title': '' },
              h(SeatmateChairGlyph, { size: 15, className: 'ekb-tab-icon' }),
              h('span', { className: 'ekb-tab-label' }, t('tabTitle'))));
        }

        /**
         * 当前同桌就是主会话时的占位说明。
         * DSH 的 InputHub 每个 SessionBinding 只有一个 SessionInputShell 和一个 Lexical editor，
         * 同一会话同时挂主区 + 右栏会让两个 ComposerContentEditable 争同一个 editor 根节点，
         * 出现草稿看似显示但提交/输入失效。因此同会话时绝不挂第二套 conversation.content。
         */
        function SameSessionNotice() {
          return h('div', { className: 'ekb-same', 'data-dsh-seatmate-same-session': '', role: 'status' },
            h('span', { className: 'ekb-same-icon', 'aria-hidden': 'true' }, h(SeatmateChairGlyph, { size: 22 })),
            h('div', { className: 'ekb-same-copy' },
              h('div', { className: 'ekb-same-title' }, t('sameAsMainTitle')),
              h('div', { className: 'ekb-same-body' }, t('sameAsMainBody'))));
        }

        /** 右栏 Tab 正文：用 SessionProvider 绑定 pinned session，再渲染 DSH 自己的会话内容。 */
        function CompanionTab(props) {
          const { useResource, useTabInfo, SessionProvider, renderFactorySlot } = props;
          const { tab } = useTabInfo();
          const resource = useResource(tab.contentId);
          const value = resource === undefined ? undefined : resource.value;
          const failed = resource !== undefined && resource.status === 'failed';
          const failure = resource !== undefined && resource.failure !== undefined ? resource.failure : undefined;
          const snap = useSyncExternalStore(uiStore.subscribe, uiStore.getSnapshot, uiStore.getSnapshot);
          const mountedMainId = useSyncExternalStore(sidebarRight.mounted.subscribe, sidebarRight.mounted.getSnapshot, sidebarRight.mounted.getSnapshot);
          // 用资源实际返回的 sessionId（可能是切换中的旧帧）判断，避免瞬态挂载重复 editor。
          const activeSessionId = typeof value?.sessionId === 'string' && value.sessionId !== ''
            ? value.sessionId
            : (typeof snap.companionId === 'string' ? snap.companionId : '');
          const sameAsMain = activeSessionId !== '' && activeSessionId === mountedMainId;

          if (sameAsMain) {
            return h('div', { className: 'ekb-root', 'data-dsh-seatmate-tab': 'same-session' },
              styleTag(),
              h(FollowBar),
              h('div', { className: 'ekb-chat' }, h(SameSessionNotice)));
          }

          if (value === undefined || failed) {
            const noPinned = failed && failure !== undefined
              && (failure.code === 'dsh-seatmate/no-pinned' || messageOf(failure) === t('tabNoPinned'));
            const message = failed
              ? (noPinned ? messageOf(failure) : t('tabFailed'))
              : t('tabLoading');
            const body = h('div', { className: 'ekb-note', 'data-tone': failed ? 'error' : 'info', role: failed ? 'alert' : 'status' },
              message);
            // 出错/加载时也渲染顶部栏，用户可以直接换一个固定会话。
            return h('div', { className: 'ekb-root', 'data-dsh-seatmate-tab': failed ? 'failed' : 'loading' },
              styleTag(),
              h(FollowBar),
              h('div', { className: 'ekb-chat' }, body));
          }
          return h('div', { className: 'ekb-root', 'data-dsh-seatmate-tab': 'ready' },
            styleTag(),
            h(FollowBar),
            h('div', { className: 'ekb-chat' },
              h(SessionProvider, { session: value.reference },
                renderFactorySlot('conversation.content', {
                  variant: 'embedded',
                  phase: 'active',
                  hero: false,
                }, { slots: { views: CompanionView } }))));
        }

        // 注册：资源提供者、tab 类型、tab 正文
        scope.effect(() => resources.register(provider), 'dsh-seatmate: 右栏会话资源');
        scope.effect(() => sidebarRightTabs.register({
          id: TAB_TYPE_ID,
          kind: KIND,
          patterns: [CURRENT_ADDRESS, `${CURRENT_ADDRESS}**`, `${LEGACY_ADDRESS_PREFIX}**`],
          priority: 'extension',
          keepMounted: true,
          canOpen: (address) => address === CURRENT_ADDRESS || legacySessionIdOf(address) !== undefined,
          title: () => t('tabTitle'),
          icon: SeatmateChairGlyph,
        }), 'dsh-seatmate: 右栏 Tab 类型');
        scope.effect(() => slots.inject('sidebar.right.pane.tab', () => slots.register({
          name: 'sidebar.right.pane.tab',
          key: TAB_TYPE_ID,
          children: { 'dshSeatmate.conversation': { kind: 'single', scope: 'session' } },
        }, CompanionTab)), 'dsh-seatmate: 右栏 Tab 正文');
        scope.effect(() => slots.inject('sidebar.right.pane.tab.title', () => slots.register({
          name: 'sidebar.right.pane.tab.title',
          key: TAB_TYPE_ID,
        }, SeatmateTabTitle)), 'dsh-seatmate: 右栏 Tab 标题（小座椅）');

        // 入口按钮：挂在会话头部 utilities（列表槽，右侧）。
        scope.effect(() => slots.inject('conversation.session.header.utilities', () => slots.register({
          name: 'conversation.session.header.utilities',
          id: 'dsh-seatmate-side-session',
          order: 10,
          inject: () => ({ onOpen: () => { void openCompanionFromButton(); } }),
        }, HeaderButton)), 'dsh-seatmate: 会话头部入口');

        // ---------- 订阅：前台主会话变化、openTabs 变化、列表加载 ----------

        let membership = new Set();

        function ourMembershipKeys() {
          return new Set(sidebarRight.openTabs.getSnapshot()
            .filter((tab) => tab.kind === KIND && tab.contentId === CURRENT_ADDRESS)
            .map((tab) => `${tab.sessionId}\u0000${tab.contentId}`));
        }

        /**
         * 检测“用户手动关闭”：某个主会话里我们的稳定 Tab 从有变无，且我们没在主动关闭任何东西。
         * 记入 closedMainIds，之后该主会话不再自动弹；用户点入口按钮才清除。
         */
        function onOpenTabsChanged() {
          const next = ourMembershipKeys();
          for (const key of membership) {
            if (next.has(key)) continue;
            if (selfClosedKeys.delete(key)) continue;
            const sep = key.indexOf('\u0000');
            const mainId = key.slice(0, sep);
            if (mainId !== '') {
              state.closedMainIds.add(mainId);
              persist();
            }
          }
          membership = next;
          refreshUi();
          scheduleReconcile(0);
        }

        function onMountedChanged() {
          const mainId = sidebarRight.mounted.getSnapshot();
          if (typeof mainId === 'string' && mainId !== '') closeLegacyTabs(mainId);
          refreshUi();
          retryMain = null;
          retryCount = 0;
          scheduleReconcile(0);
        }

        function onSessionsListChanged() {
          refreshUi();
          if (typeof state.companionId === 'string' && listed(state.companionId)) {
            // 若资源流之前因未知会话/暂未列出失败，列表更新时唤醒它重试。
            notifyPinChanged();
            scheduleReconcile(0);
          }
        }

        scope.effect(() => {
          closeAllLegacyTabs();
          membership = ourMembershipKeys();
          const offMounted = sidebarRight.mounted.subscribe(onMountedChanged);
          const offTabs = sidebarRight.openTabs.subscribe(onOpenTabsChanged);
          const offList = sessions.list.subscribe(onSessionsListChanged);
          uiStore.set({ ready: true, companionId: state.companionId, follow: state.follow });
          refreshUi();
          scheduleReconcile(0);
          return () => {
            disposed = true;
            if (retryTimer !== null) { clearTimeout(retryTimer); retryTimer = null; }
            offMounted?.();
            offTabs?.();
            offList?.();
          };
        }, 'dsh-seatmate: 前台会话/右栏/列表订阅');
      });
    }

    return {
      name: 'dsh-seatmate',
      inject: ['slots', 'locale', 'sessions'],
      apply(ctx) {
        activate(ctx);
      },
    };
  },
});
