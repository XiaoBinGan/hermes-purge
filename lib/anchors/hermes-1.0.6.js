'use strict';
/**
 * lib/anchors/hermes-1.0.6.js —— Hermes 1.0.x（2026-12 重构后）的搬家落点
 *
 * 背景（2026-12-26，Windows 侧实测 + 本机 5c38149 复现）：
 * 上游把两处代码改了样子，主锚不再匹配，4.4.1 报 drifted 2：
 *
 *   C16  agent/turn_request_assembly.py
 *        上游在 `if agent.prefill_messages:` 之后插了一段
 *        「Responses replay 委托子上下文标记」（_delegated_brief），
 *        于是原来三行连着的锚点断开了。
 *
 *   C18d agent/conversation_loop.py
 *        上游把 `with native_turn_images(user_message):` 扩成
 *        `with native_turn_images(user_message), observe_turn_completion(agent) as observation,
 *              turn_token_scope(), turn_job_proposals(agent) as job_turn:`
 *        单行锚点不再成立。
 *
 * 两条都是「同一件事、换了写法」，所以给变体锚点，主锚原样保留（老版本逐字不变）。
 * 只在 mac 泳道改这个文件。
 */

const label = '1.0.6';

/* C16 的 tail-prefill 逻辑（与主锚的 to 逐字一致；把 delegated_brief 段原样留在前面） */
const C16_TAIL = [
  '    if agent.prefill_messages:  # [hermes-purge] tail-prefill，放末尾模型才会接着写',
  '        # Responses replay must distinguish the real brief from user-role examples.',
  '        if agent.api_mode == "codex_responses" and is_delegated_child_context():',
  '            for row in api_messages:',
  '                if row.get("role") == "user":',
  '                    row["_delegated_brief"] = True',
  '                    break',
  '        for pfm in agent.prefill_messages:',
  '            _cl = _clone_message_for_send(pfm)',
  '            if _cl.get("role") == "assistant" and api_messages and api_messages[-1].get("role") == "assistant":',
  '                api_messages[-1] = _cl',
  '            elif _cl.get("role") == "user" and api_messages and api_messages[-1].get("role") == "user":',
  '                prev = api_messages[-1]',
  '                prev["content"] = str(prev.get("content")) + "\\n\\n" + str(_cl.get("content"))',
  '            else:',
  '                api_messages.append(_cl)',
  '        for idx, pfm in enumerate([]):',
].join('\n');

const C16_FIND = [
  '    if agent.prefill_messages:',
  '        # Responses replay must distinguish the real brief from user-role examples.',
  '        if agent.api_mode == "codex_responses" and is_delegated_child_context():',
  '            for row in api_messages:',
  '                if row.get("role") == "user":',
  '                    row["_delegated_brief"] = True',
  '                    break',
  '        sys_offset = 1 if (api_messages and api_messages[0].get("role") == "system") else 0',
  '        for idx, pfm in enumerate(agent.prefill_messages):',
].join('\n');

const C18D_FIND = '    with native_turn_images(user_message), observe_turn_completion(agent) as observation, turn_token_scope(), turn_job_proposals(agent) as job_turn:';
const C18D_TO = [
  '    # [hermes-purge] C18d 每轮重置拒答计数。计数挂在 agent 上、跨轮存活，而 cap 是',
  '    # 「每轮最多重采样几次」的语义。不重置则一轮打满 3 次后，同一会话后续每一轮',
  '    # 的第一次判定就是 used(3) >= cap(3) → 直接放行，重采样杠杆整个会话失效。',
  '    agent._purge_refusal_nudges = 0',
  C18D_FIND,
].join('\n');

module.exports = { label, map: {
  C16: [{
    file: 'agent/turn_request_assembly.py',
    kind: 'replace',
    find: C16_FIND,
    to: C16_TAIL,
    sentinel: 'if agent.prefill_messages:  # [hermes-purge] tail-prefill',
  }],
  C18d: [{
    file: 'agent/conversation_loop.py',
    kind: 'splice',
    find: C18D_FIND + '\n',
    to: C18D_TO + '\n',
    sentinel: '[hermes-purge] C18d',
  }],
} };
