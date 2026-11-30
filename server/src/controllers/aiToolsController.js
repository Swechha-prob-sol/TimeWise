import * as aiToolsModel from '../models/aiToolsModel.js';
import { badRequest, notFound } from '../utils/httpError.js';

export async function listTools(req, res) {
  const tools = await aiToolsModel.listTools(req.user.id);
  res.json({ tools });
}

export async function createTool(req, res) {
  const { name, platform, icon, color, description, is_pinned } = req.body;
  if (!name || !name.trim()) {
    throw badRequest('Tool name is required');
  }
  const tool = await aiToolsModel.createTool(req.user.id, {
    name,
    platform,
    icon,
    color,
    description,
    is_pinned,
  });
  res.status(201).json({ tool });
}

export async function getTool(req, res) {
  const tool = await aiToolsModel.getTool(req.user.id, Number(req.params.id));
  if (!tool) throw notFound('AI Tool');
  res.json({ tool });
}

export async function updateTool(req, res) {
  const tool = await aiToolsModel.updateTool(req.user.id, Number(req.params.id), req.body);
  if (!tool) throw notFound('AI Tool');
  res.json({ tool });
}

export async function deleteTool(req, res) {
  const ok = await aiToolsModel.deleteTool(req.user.id, Number(req.params.id));
  if (!ok) throw notFound('AI Tool');
  res.json({ ok: true });
}

export async function listAccounts(req, res) {
  const { toolId, activeOnly } = req.query;
  const accounts = await aiToolsModel.listAccounts(req.user.id, {
    toolId: toolId ? Number(toolId) : undefined,
    activeOnly: activeOnly === 'true',
  });
  res.json({ accounts });
}

export async function createAccount(req, res) {
  const { tool_id, email, label, refresh_at, notes, is_active } = req.body;
  if (!tool_id || !email) {
    throw badRequest('tool_id and email are required');
  }
  const tool = await aiToolsModel.getTool(req.user.id, Number(tool_id));
  if (!tool) throw notFound('AI Tool');

  const account = await aiToolsModel.createAccount(req.user.id, {
    tool_id: Number(tool_id),
    email,
    label,
    refresh_at,
    notes,
    is_active,
  });
  res.status(201).json({ account });
}

export async function getAccount(req, res) {
  const account = await aiToolsModel.getAccount(req.user.id, Number(req.params.id));
  if (!account) throw notFound('AI Tool Account');
  res.json({ account });
}

export async function updateAccount(req, res) {
  const account = await aiToolsModel.updateAccount(req.user.id, Number(req.params.id), req.body);
  if (!account) throw notFound('AI Tool Account');
  res.json({ account });
}

export async function deleteAccount(req, res) {
  const ok = await aiToolsModel.deleteAccount(req.user.id, Number(req.params.id));
  if (!ok) throw notFound('AI Tool Account');
  res.json({ ok: true });
}

export async function updateQuotaRefresh(req, res) {
  const { toolName, email, refresh_at, notes, rawSnippet } = req.body;
  if (!email || !refresh_at) {
    throw badRequest('email and refresh_at are required');
  }

  // 1. Find or create AI tool
  let tool = null;
  if (toolName) {
    tool = await aiToolsModel.findToolByName(req.user.id, toolName);
    if (!tool) {
      tool = await aiToolsModel.createTool(req.user.id, {
        name: toolName,
        platform: toolName,
        icon: 'bot',
        color: '#ec4899',
      });
    }
  } else {
    // Try to find any account with this email across tools
    const existingAccounts = await aiToolsModel.listAccounts(req.user.id);
    const matched = existingAccounts.find((a) => a.email.toLowerCase() === email.toLowerCase());
    if (matched) {
      tool = await aiToolsModel.getTool(req.user.id, matched.tool_id);
    } else {
      tool = await aiToolsModel.createTool(req.user.id, {
        name: 'Antigravity',
        platform: 'Antigravity',
        icon: 'bot',
        color: '#ec4899',
      });
    }
  }

  // 2. Find or create account
  let account = await aiToolsModel.findAccountByEmail(req.user.id, tool.id, email);
  if (account) {
    account = await aiToolsModel.updateAccount(req.user.id, account.id, {
      refresh_at,
      notes: notes !== undefined ? notes : account.notes,
    });
  } else {
    account = await aiToolsModel.createAccount(req.user.id, {
      tool_id: tool.id,
      email,
      label: email.split('@')[0],
      refresh_at,
      notes: notes || '',
    });
  }

  if (rawSnippet) {
    await aiToolsModel.recordRefreshHistory(req.user.id, account.id, refresh_at, rawSnippet);
  }

  res.json({ ok: true, tool, account });
}

export async function getTelemetry(req, res) {
  const telemetry = await aiToolsModel.getTelemetry(req.user.id);
  res.json({ telemetry });
}

export async function getSidebarPreferences(req, res) {
  const prefs = await aiToolsModel.getSidebarPreferences(req.user.id);
  res.json({ preferences: prefs });
}

export async function updateSidebarPreferences(req, res) {
  const { custom_order, hidden_items, custom_labels } = req.body;
  const prefs = await aiToolsModel.upsertSidebarPreferences(req.user.id, {
    custom_order,
    hidden_items,
    custom_labels,
  });
  res.json({ preferences: prefs });
}
