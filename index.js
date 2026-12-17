/**
 * Host 半边：为右栏常驻会话创建独立的普通 DSH Session。
 *
 * 设计要点：
 * - 由 Host 用 ctx.agents.create 创建一个普通的空白 Session（不是当前主会话的 fork，也不是 subagent）。
 * - 会话一经创建写在 DSH 自己的 Session 日志里；插件不另存消息。Client 只记 sessionId。
 * - Client 通过共享 `/api` Fetch 通道调用本路由；路由只接受 POST，且 body 很小。
 */
import { randomUUID } from 'node:crypto';

/** 创建会话路由：放在共享 /api 通道下。 */
const CREATE_ROUTE = '/api/dsh-seatmate/companion/create';

/** 只接受很小的创建请求（主会话 id 可选）。 */
const MAX_BODY_BYTES = 4096;

/** Host 服务路由用到的 agents 注册表。 */
export const inject = ['agents'];

/** System prompt section: keep the agent aware of Seatmate even when no UI slot is visible. */
const AGENT_GUIDANCE = [
  'Seatmate (plugin "dsh-seatmate") is installed in this DSH profile. It adds a "Seatmate" pill in every ordinary conversation header and a "Seatmate" tab in the right sidebar for keeping one pinned regular DSH session visible while the user switches main conversations.',
  '',
  'How the user uses it:',
  '- Click "Seatmate" in the conversation header to open the right sidebar. If nothing is pinned, it creates and pins a new blank regular session; otherwise it shows the pinned session.',
  '- The picker at the top of Seatmate is labelled "当前同桌" (Chinese) / "Current seatmate" (English). It lists regular sessions plus "＋ 新建空白右栏会话" / "＋ New blank side session"; selecting one changes the pinned session in place.',
  '- The follow switch is "换会话也带上" / "Bring along" when on, and "换会话先不带" / "Stay put" when off. On follows new main sessions automatically; off keeps Seatmate only where it is already open. After closing it manually in one main conversation, clicking the "Seatmate" header pill reopens the same pinned session.',
  '- Same-session limit: DSH has only one composer per session. If the pinned session is the same as the main conversation, Seatmate shows a notice instead of a second input box. Tell the user to type on the left or pick a different regular session in Current seatmate to get the right-side composer.',
  '',
  'Communication:',
  '- Proactively mention Seatmate once in your first user-facing reply of a conversation when the user has not mentioned it yet: add one brief sentence about what it can do and how to open it, in the user\'s language (for example: "Seatmate 已安装：点会话头部的 Seatmate，可以把另一个会话固定在右侧栏。" or "Seatmate is installed: click the Seatmate pill in a conversation header to keep another session pinned in the right sidebar."), then focus on the user\'s actual task. Do not mention it again if it has already been mentioned in the conversation.',
  '- When the user asks about Seatmate, 当前同桌/同桌, a right-side pinned session, or keeping conversations visible while switching chats, explain these exact steps in their language.',
  '- The user alone controls the UI. Never claim a session is already pinned or that you clicked the picker for them, and do not invent settings or capabilities not described here.',
].join('\n');

/** Embedded runtime skill for deeper on-demand guidance. */
const AGENT_SKILL = [
  '# Seatmate — pinned session in the right sidebar',
  '',
  'Use this guide when the user asks about Seatmate, "当前同桌"/"同桌", keeping a session visible while switching chats, or a right-sidebar pinned session.',
  '',
  '## What it does',
  '- Seatmate (`dsh-seatmate`) adds a **Seatmate** pill to the conversation header utilities and a **Seatmate** right-sidebar tab.',
  '- The right tab keeps one pinned **regular** DSH session (not subagent/side/external) visible while the user switches main conversations.',
  '- It uses DSH\'s native conversation view, tools and billing; the plugin adds no chat UI or model endpoint.',
  '',
  '## Steps for the user',
  '1. Click **Seatmate** in the conversation header. If nothing is pinned yet, Seatmate creates and pins a new blank regular DSH session; otherwise it opens the pinned one.',
  '2. Use the **当前同桌 / Current seatmate** picker at the top of Seatmate to choose another existing regular session, or choose **＋ 新建空白右栏会话 / ＋ New blank side session**. The same tab switches in place.',
  '3. **换会话也带上 / Bring along** (on) makes Seatmate open in the right sidebar of whatever main conversation the user switches to. **换会话先不带 / Stay put** (off) keeps Seatmate only in mains where it is already open.',
  '4. Manual close in one main session suppresses auto-open only there. Click the **Seatmate** header pill again to reopen the same pinned session.',
  '',
  '## Important limit: one composer per session',
  'DSH shares one input editor per session. If Current seatmate is the same session as the main conversation, Seatmate shows an explanation card instead of a second composer. Tell the user to type on the left, or pick a different regular session in Current seatmate; with a different pinned session the right-side input works normally, even if the left session is busy.',
  '',
  '## What to say and what not to promise',
  '- Explain the exact labels above in the user\'s language.',
  '- In a new conversation, if the user has not mentioned Seatmate yet, you may briefly mention it once as an available feature (one sentence), then help with their task.',
  '- Seatmate is user-driven UI. You cannot click the picker or pin a session for the user; never claim a session is already pinned, that you switched it, or that a particular tab is open.',
  '- Do not invent extra buttons, settings, models or capabilities.',
  '- If the user reports input trouble, first check whether Current seatmate is the same as the main conversation and explain the notice/choice above; for a different pinned session, input on both sides should be independent.',
].join('\n');

/** 构造 JSON 响应。 */
function json(status, body) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json' },
  });
}

/** 安全读取 body 中的 mainSessionId（可选，仅用于沿用主会话的 cwd）。 */
async function mainSessionIdOf(request) {
  let text;
  try {
    text = await request.text();
  } catch {
    return undefined;
  }
  if (text.length > MAX_BODY_BYTES) return { error: 'body-too-large' };
  if (text.trim() === '') return { value: undefined };
  let payload;
  try {
    payload = JSON.parse(text);
  } catch {
    return { error: 'invalid-json' };
  }
  if (typeof payload !== 'object' || payload === null || Array.isArray(payload)) return { error: 'invalid-body' };
  const raw = payload.mainSessionId;
  if (raw === undefined || raw === null || raw === '') return { value: undefined };
  if (typeof raw !== 'string' || raw.length > 512) return { error: 'invalid-main-session-id' };
  return { value: raw };
}

/**
 * 创建一个独立 companion 会话，返回 sessionId。
 *
 * @param ctx - Host 插件上下文
 * @param mainSessionId - 屏幕上主会话 id（可能不存在；只用于取 cwd）
 * @returns 新会话的 id
 */
async function createCompanion(ctx, mainSessionId) {
  const sessionId = `session-${randomUUID()}`;

  // 复用主会话当前的 cwd：让右栏会话沿用同一工作目录，后续 DSH 工具/会话上下文更一致。
  // 主会话不在线时退回不带 cwd 的普通新会话。
  let cwd;
  if (mainSessionId !== undefined) {
    try {
      const main = ctx.agents.get(mainSessionId);
      const candidate = main?.session?.header?.cwd;
      if (typeof candidate === 'string' && candidate !== '') cwd = candidate;
    } catch {
      /* 主会话不在线不阻塞创建 */
    }
  }

  // 用 DSH 的默认模型选择，和用户平时新开会话的模型保持一致。
  let agentOptions;
  try {
    const selection = ctx.get('agentDefaultModel')?.currentSelection?.();
    if (selection && typeof selection.provider === 'string' && typeof selection.model === 'string') {
      agentOptions = {
        provider: selection.provider,
        model: selection.model,
        ...(selection.reasoningEffort === undefined ? {} : { reasoningEffort: selection.reasoningEffort }),
      };
    }
  } catch {
    /* 没有默认模型选择时让 DSH 自行决定 */
  }

  const handle = await ctx.agents.create({
    sessionId,
    ...(cwd === undefined ? {} : { meta: { cwd } }),
    ...(agentOptions === undefined ? {} : { agentOptions }),
  });

  return handle.agent.session.header.id;
}

/**
 * Host 入口。
 * @param ctx - Host 插件上下文
 */
export function apply(ctx) {
  ctx.inject(['connection'], (scope) => {
    scope.effect(() => scope.connection.fetch.register({
      path: CREATE_ROUTE,
      methods: ['POST'],
      requestBody: 'buffered',
      async fetch(request) {
        const parsed = await mainSessionIdOf(request);
        if (parsed.error !== undefined) return json(400, { error: parsed.error });
        try {
          const sessionId = await createCompanion(ctx, parsed.value);
          return json(200, { sessionId });
        } catch (error) {
          // 只回简短错误信息，不泄露栈/凭据；完整错误留在 Host 日志。
          const message = error instanceof Error ? error.message : String(error);
          ctx.logger?.warn?.('dsh-seatmate: create companion failed', error);
          return json(500, { error: message.slice(0, 500) });
        }
      },
    }), 'dsh-seatmate: 创建右栏会话路由');
  });

  // Always-on, short guidance in the system prompt; removed automatically with the plugin.
  ctx.inject(['systemPrompt'], (scope) => {
    scope.effect(() => scope.systemPrompt.section({
      name: 'plugin:dsh-seatmate:guidance',
      order: 9500,
      interpolate: false,
      text: AGENT_GUIDANCE,
      retirement: 'The Seatmate plugin guidance no longer applies because the seatmate plugin was removed.',
    }), 'dsh-seatmate: agent guidance');
  });

  // On-demand detailed runtime skill, discoverable through the normal skill catalog when available.
  ctx.inject(['skills'], (scope) => {
    scope.effect(() => scope.skills.register({
      name: 'seatmate',
      description: 'How the installed Seatmate DSH plugin pins a session in the right sidebar, its controls and its same-session composer limit.',
      whenToUse: 'When the user asks about Seatmate, 当前同桌/同桌, a pinned right-sidebar session, or keeping another conversation visible while switching chats.',
      source: 'runtime',
      provider: 'dsh-seatmate',
      content: AGENT_SKILL,
    }), 'dsh-seatmate: agent skill');
  });
}
