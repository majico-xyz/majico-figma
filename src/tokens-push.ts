import type { ProjectDesignTokensJson } from "@majico-xyz/design-tokens";

export type FigmaColor = { r: number; g: number; b: number; a: number };

export type FigmaVariablesPushResult =
  | {
      ok: true;
      collectionId?: string;
      variableCount: number;
      modeIds?: { light: string; dark: string };
      variableIds?: Record<string, string>;
    }
  | { ok: false; error: string; status?: number };

export type FigmaVariablesSyncIds = {
  collectionId: string;
  modeIds: { light: string; dark: string };
  variableIds: Record<string, string>;
};

const COLLECTION_NAME = "Majico Brand";
const TEMP_COLLECTION = "temp_majico_collection";
const TEMP_MODE_LIGHT = "temp_mode_light";
const TEMP_MODE_DARK = "temp_mode_dark";

const COLOR_KEYS = [
  "bg",
  "bgMuted",
  "text",
  "textMuted",
  "accent",
  "accentOn",
  "border",
] as const;

/** Parse #rgb or #rrggbb to Figma 0–1 RGBA. */
export function hexToFigmaColor(hex: string): FigmaColor {
  const raw = hex.replace(/^#/, "");
  let r = 0;
  let g = 0;
  let b = 0;
  if (raw.length === 3) {
    r = parseInt(raw[0] + raw[0], 16);
    g = parseInt(raw[1] + raw[1], 16);
    b = parseInt(raw[2] + raw[2], 16);
  } else if (raw.length >= 6) {
    r = parseInt(raw.slice(0, 2), 16);
    g = parseInt(raw.slice(2, 4), 16);
    b = parseInt(raw.slice(4, 6), 16);
  }
  return { r: r / 255, g: g / 255, b: b / 255, a: 1 };
}

function buildVariableModeValues(
  tokens: ProjectDesignTokensJson,
  resolveVariableId: (key: (typeof COLOR_KEYS)[number]) => string,
  resolveModeId: (mode: "light" | "dark") => string
): Array<Record<string, unknown>> {
  const variableModeValues: Array<Record<string, unknown>> = [];
  for (const key of COLOR_KEYS) {
    const variableId = resolveVariableId(key);
    const lightHex = tokens.light.color[key as keyof typeof tokens.light.color];
    const darkHex = tokens.dark.color[key as keyof typeof tokens.dark.color];
    if (typeof lightHex === "string") {
      variableModeValues.push({
        variableId,
        modeId: resolveModeId("light"),
        value: hexToFigmaColor(lightHex),
      });
    }
    if (typeof darkHex === "string") {
      variableModeValues.push({
        variableId,
        modeId: resolveModeId("dark"),
        value: hexToFigmaColor(darkHex),
      });
    }
  }
  return variableModeValues;
}

/** Build Figma Variables POST body from compiled design tokens (initial CREATE). */
export function buildFigmaVariablesPayload(
  tokens: ProjectDesignTokensJson
): Record<string, unknown> {
  const variables: Array<Record<string, unknown>> = [];

  for (const key of COLOR_KEYS) {
    const tempVarId = `temp_var_${key}`;
    variables.push({
      action: "CREATE",
      id: tempVarId,
      name: `color/${key}`,
      variableCollectionId: TEMP_COLLECTION,
      resolvedType: "COLOR",
    });
  }

  return {
    variableCollections: [
      {
        action: "CREATE",
        id: TEMP_COLLECTION,
        name: COLLECTION_NAME,
        initialModeId: TEMP_MODE_LIGHT,
      },
    ],
    variableModes: [
      {
        action: "CREATE",
        id: TEMP_MODE_DARK,
        name: "Dark",
        variableCollectionId: TEMP_COLLECTION,
      },
    ],
    variables,
    variableModeValues: buildVariableModeValues(
      tokens,
      (key) => `temp_var_${key}`,
      (mode) => (mode === "light" ? TEMP_MODE_LIGHT : TEMP_MODE_DARK)
    ),
  };
}

/**
 * Build UPDATE payload when sync ledger already has Figma variable IDs.
 * Figma Variables REST supports value updates; collection/mode IDs are reused.
 */
export function buildFigmaVariablesUpdatePayload(
  tokens: ProjectDesignTokensJson,
  existing: FigmaVariablesSyncIds
): Record<string, unknown> {
  const variables = COLOR_KEYS.map((key) => ({
    action: "UPDATE",
    id: existing.variableIds[key],
    name: `color/${key}`,
    variableCollectionId: existing.collectionId,
    resolvedType: "COLOR",
  }));

  return {
    variableCollections: [
      {
        action: "UPDATE",
        id: existing.collectionId,
        name: COLLECTION_NAME,
      },
    ],
    variables,
    variableModeValues: buildVariableModeValues(
      tokens,
      (key) => existing.variableIds[key],
      (mode) =>
        mode === "light" ? existing.modeIds.light : existing.modeIds.dark
    ),
  };
}

function parseFigmaVariablesResponse(body: {
  meta?: { tempIdToRealId?: Record<string, string> };
}): {
  collectionId?: string;
  modeIds?: { light: string; dark: string };
  variableIds?: Record<string, string>;
} {
  const realIds = body.meta?.tempIdToRealId ?? {};
  const collectionId = realIds[TEMP_COLLECTION];
  const modeIds = {
    light: realIds[TEMP_MODE_LIGHT],
    dark: realIds[TEMP_MODE_DARK],
  };
  const variableIds: Record<string, string> = {};
  for (const key of COLOR_KEYS) {
    const id = realIds[`temp_var_${key}`];
    if (id) variableIds[key] = id;
  }
  return {
    collectionId,
    modeIds:
      modeIds.light && modeIds.dark
        ? { light: modeIds.light, dark: modeIds.dark }
        : undefined,
    variableIds: Object.keys(variableIds).length > 0 ? variableIds : undefined,
  };
}

/**
 * Push design tokens to Figma Variables REST API.
 * Requires Enterprise + file_variables:write on the access token.
 */
async function postFigmaVariables(
  accessToken: string,
  fileKey: string,
  payload: Record<string, unknown>
): Promise<FigmaVariablesPushResult> {
  const res = await fetch(
    `https://api.figma.com/v1/files/${encodeURIComponent(fileKey)}/variables`,
    {
      method: "POST",
      headers: {
        "X-Figma-Token": accessToken,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(payload),
    }
  );

  if (!res.ok) {
    let message = res.statusText;
    try {
      const errBody = (await res.json()) as { message?: string; err?: string };
      message = errBody.message ?? errBody.err ?? message;
    } catch {
      /* ignore */
    }
    return { ok: false, error: message, status: res.status };
  }

  const body = (await res.json()) as {
    meta?: { tempIdToRealId?: Record<string, string> };
  };
  const parsed = parseFigmaVariablesResponse(body);
  return {
    ok: true,
    collectionId: parsed.collectionId,
    variableCount: COLOR_KEYS.length,
    modeIds: parsed.modeIds,
    variableIds: parsed.variableIds,
  };
}

/** Initial CREATE push — always creates a new Majico Brand collection. */
export async function pushDesignTokensToFigma(input: {
  accessToken: string;
  fileKey: string;
  tokens: ProjectDesignTokensJson;
}): Promise<FigmaVariablesPushResult> {
  return postFigmaVariables(
    input.accessToken,
    input.fileKey,
    buildFigmaVariablesPayload(input.tokens)
  );
}

/**
 * Incremental token sync — UPDATE when ledger IDs exist, otherwise CREATE.
 * Idempotent: unchanged hashes should be filtered by the sync planner before calling.
 */
export async function syncDesignTokensToFigma(input: {
  accessToken: string;
  fileKey: string;
  tokens: ProjectDesignTokensJson;
  existingIds?: FigmaVariablesSyncIds | null;
}): Promise<FigmaVariablesPushResult> {
  const existingIds = input.existingIds;
  const canUpdate =
    Boolean(existingIds?.collectionId) &&
    Boolean(existingIds?.modeIds?.light) &&
    Boolean(existingIds?.modeIds?.dark) &&
    Object.keys(existingIds?.variableIds ?? {}).length > 0;

  const payload = canUpdate
    ? buildFigmaVariablesUpdatePayload(input.tokens, existingIds!)
    : buildFigmaVariablesPayload(input.tokens);

  const result = await postFigmaVariables(
    input.accessToken,
    input.fileKey,
    payload
  );

  if (!result.ok) return result;

  if (canUpdate && existingIds) {
    return {
      ok: true,
      collectionId: existingIds.collectionId,
      variableCount: COLOR_KEYS.length,
      modeIds: existingIds.modeIds,
      variableIds: existingIds.variableIds,
    };
  }

  return result;
}
