import mermaid from 'mermaid';
import type {MermaidConfig, RenderResult} from 'mermaid';

export type CachedMermaidResult = {
  id: string;
  result: RenderResult;
};

export type RenderPriority = 'high' | 'low';

export type RenderRequestHandle = {
  promise: Promise<CachedMermaidResult>;
  promote: () => void;
  cancel: () => void;
};

type TaskListener = {
  resolve: (value: CachedMermaidResult) => void;
  reject: (reason: unknown) => void;
};

type QueueTask = {
  cacheKey: string;
  text: string;
  config: MermaidConfig;
  priority: RenderPriority;
  started: boolean;
  listeners: Set<TaskListener>;
};

const HEIGHT_STORAGE_KEY = 'goframe:mermaid-heights:v1';
const MAX_STORED_HEIGHTS = 200;
const MAX_MEMORY_CACHE = 120;
const VIEWPORT_WIDTH_TOLERANCE_PX = 120;

let nextSvgSeq = 0;
const renderCache = new Map<string, CachedMermaidResult>();
const taskByKey = new Map<string, QueueTask>();
const pendingQueue: QueueTask[] = [];
let isRendering = false;
let idleScheduled = false;
let cancelIdleScheduled: (() => void) | null = null;

function nextMermaidId(): string {
  nextSvgSeq += 1;
  return `mermaid-svg-${nextSvgSeq}`;
}

/**
 * Deterministic compact hash safe for CSS attribute selectors (`^[a-z0-9]+$`).
 * Produces identical keys in SSR and client so hydration stays completely clean.
 */
export function hashMermaidKey(text: string): string {
  let h1 = 0x811c9dc5;
  let h2 = 0x9e3779b9;
  for (let i = 0; i < text.length; i += 1) {
    const ch = text.charCodeAt(i);
    h1 ^= ch;
    h1 = Math.imul(h1, 0x01000193);
    h2 ^= ch;
    h2 = Math.imul(h2, 0x85ebca6b);
  }
  return `m${(h1 >>> 0).toString(36)}${(h2 >>> 0).toString(36)}`;
}

/**
 * Deterministic placeholder height estimate used on first visit before a real
 * rendered height is saved in sessionStorage. Excludes style/init directives so
 * richly styled diagrams do not over-inflate the placeholder box.
 */
export function estimateDiagramHeight(text: string): number {
  const rawLines = text.split(/\r?\n/);
  let structuralLines = 0;
  let subgraphs = 0;
  let kind: 'sequence' | 'timeline' | 'horizontal' | 'vertical' = 'vertical';
  let sawHeader = false;

  for (const raw of rawLines) {
    const line = raw.trim();
    if (!line || line.startsWith('%%')) {
      continue;
    }
    if (!sawHeader) {
      sawHeader = true;
      if (/^sequenceDiagram\b/i.test(line)) {
        kind = 'sequence';
      } else if (/^timeline\b/i.test(line)) {
        kind = 'timeline';
      } else if (/^(?:flowchart|graph)\s+(?:LR|RL)\b/i.test(line)) {
        kind = 'horizontal';
      }
      continue;
    }
    if (/^(?:classDef|style|linkStyle|class|direction)\b/i.test(line)) {
      continue;
    }
    if (/^end$/i.test(line)) {
      continue;
    }
    if (/^subgraph\b/i.test(line)) {
      subgraphs += 1;
      continue;
    }
    structuralLines += 1;
  }

  let estimated: number;
  if (kind === 'sequence') {
    estimated = 150 + structuralLines * 28;
    return Math.max(200, Math.min(440, estimated));
  }
  if (kind === 'timeline') {
    return 280;
  }
  if (kind === 'horizontal') {
    estimated = 150 + subgraphs * 40 + structuralLines * 8;
    return Math.max(180, Math.min(340, estimated));
  }
  estimated = 170 + subgraphs * 48 + structuralLines * 14;
  return Math.max(200, Math.min(440, estimated));
}

export function buildCacheKey(text: string, config: MermaidConfig): string {
  return `${JSON.stringify(config)}::${text}`;
}

export function getCachedMermaidResult(
  cacheKey: string,
): CachedMermaidResult | null {
  const hit = renderCache.get(cacheKey);
  if (!hit) {
    return null;
  }
  // Refresh LRU order.
  renderCache.delete(cacheKey);
  renderCache.set(cacheKey, hit);
  return hit;
}

function setCachedMermaidResult(
  cacheKey: string,
  entry: CachedMermaidResult,
): void {
  if (renderCache.has(cacheKey)) {
    renderCache.delete(cacheKey);
  }
  renderCache.set(cacheKey, entry);
  if (renderCache.size > MAX_MEMORY_CACHE) {
    const oldestKey = renderCache.keys().next().value;
    if (oldestKey !== undefined) {
      renderCache.delete(oldestKey);
    }
  }
}

/**
 * Rewrites Mermaid's root/marker/style IDs so a cached SVG can be safely
 * mounted in multiple places at once (e.g. inline preview + fullscreen dialog).
 */
export function scopeRenderResult(
  cached: CachedMermaidResult,
  targetId: string,
): RenderResult {
  if (cached.id === targetId) {
    return cached.result;
  }
  return {
    ...cached.result,
    svg: cached.result.svg.split(cached.id).join(targetId),
  };
}

export function allocateInstanceId(): string {
  return nextMermaidId();
}

export function rememberDiagramHeight(key: string, height: number): void {
  if (typeof window === 'undefined' || !Number.isFinite(height)) {
    return;
  }
  const rounded = Math.round(height);
  if (rounded < 60 || rounded > 3000) {
    return;
  }
  try {
    const vw = Math.round(window.innerWidth || 0);
    const raw = window.sessionStorage.getItem(HEIGHT_STORAGE_KEY);
    let data: {vw: number; h: Record<string, number>; order: string[]} = {
      vw,
      h: {},
      order: [],
    };
    if (raw) {
      const parsed = JSON.parse(raw);
      if (
        parsed &&
        typeof parsed === 'object' &&
        typeof parsed.vw === 'number' &&
        Math.abs(vw - parsed.vw) <= VIEWPORT_WIDTH_TOLERANCE_PX &&
        parsed.h &&
        typeof parsed.h === 'object'
      ) {
        data = {
          vw: parsed.vw,
          h: {...parsed.h},
          order: Array.isArray(parsed.order)
            ? parsed.order.filter(
                (item: unknown): item is string => typeof item === 'string',
              )
            : Object.keys(parsed.h),
        };
      }
    }
    if (data.h[key] === rounded) {
      return;
    }
    data.h[key] = rounded;
    data.order = data.order.filter((item) => item !== key);
    data.order.push(key);
    while (data.order.length > MAX_STORED_HEIGHTS) {
      const evicted = data.order.shift();
      if (evicted) {
        delete data.h[evicted];
      }
    }
    window.sessionStorage.setItem(HEIGHT_STORAGE_KEY, JSON.stringify(data));
  } catch {
    // Ignore storage quota / privacy mode failures.
  }
}

function clearIdleWait(): void {
  if (cancelIdleScheduled) {
    cancelIdleScheduled();
    cancelIdleScheduled = null;
  }
  idleScheduled = false;
}

function yieldToMain(): Promise<void> {
  if (typeof window === 'undefined') {
    return Promise.resolve();
  }
  return new Promise((resolve) => {
    let settled = false;
    const done = () => {
      if (settled) {
        return;
      }
      settled = true;
      resolve();
    };
    // Background tabs throttle rAF; timeout guarantees the queue never stalls.
    const timer = window.setTimeout(done, 32);
    if (typeof window.requestAnimationFrame === 'function') {
      window.requestAnimationFrame(() => {
        window.clearTimeout(timer);
        done();
      });
    }
  });
}

function takeNextTask(priority: RenderPriority): QueueTask | null {
  const index = pendingQueue.findIndex((task) => task.priority === priority);
  if (index === -1) {
    return null;
  }
  const [task] = pendingQueue.splice(index, 1);
  return task ?? null;
}

async function runSingleTask(task: QueueTask): Promise<void> {
  task.started = true;
  isRendering = true;
  const id = nextMermaidId();

  try {
    // Re-initialize before each serial render so %%{init:...}%% directives from
    // an earlier diagram can never leak into a subsequent diagram.
    mermaid.mermaidAPI.initialize(task.config);
    const result = await mermaid.render(id, task.text);
    const entry: CachedMermaidResult = {id, result};
    setCachedMermaidResult(task.cacheKey, entry);
    taskByKey.delete(task.cacheKey);
    for (const listener of task.listeners) {
      listener.resolve(entry);
    }
  } catch (error) {
    if (typeof document !== 'undefined') {
      document.querySelector(`#d${id}`)?.remove();
    }
    taskByKey.delete(task.cacheKey);
    for (const listener of task.listeners) {
      listener.reject(error);
    }
  } finally {
    task.listeners.clear();
    isRendering = false;
    await yieldToMain();
    scheduleDrain();
  }
}

function scheduleDrain(): void {
  if (isRendering || pendingQueue.length === 0) {
    return;
  }

  const highTask = takeNextTask('high');
  if (highTask) {
    clearIdleWait();
    void runSingleTask(highTask);
    return;
  }

  if (idleScheduled) {
    return;
  }

  idleScheduled = true;
  const runLowTask = () => {
    idleScheduled = false;
    cancelIdleScheduled = null;
    if (isRendering) {
      return;
    }
    const nextTask = takeNextTask('high') ?? takeNextTask('low');
    if (nextTask) {
      void runSingleTask(nextTask);
    }
  };

  if (typeof window !== 'undefined') {
    const win = window as Window & {
      requestIdleCallback?: (
        callback: () => void,
        options?: {timeout: number},
      ) => number;
      cancelIdleCallback?: (handle: number) => void;
    };
    if (
      typeof win.requestIdleCallback === 'function' &&
      typeof win.cancelIdleCallback === 'function'
    ) {
      const handle = win.requestIdleCallback(runLowTask, {timeout: 300});
      cancelIdleScheduled = () => win.cancelIdleCallback?.(handle);
    } else {
      const timer = win.setTimeout(runLowTask, 80);
      cancelIdleScheduled = () => win.clearTimeout(timer);
    }
  } else {
    runLowTask();
  }
}

export function requestMermaidRender({
  text,
  config,
  priority,
}: {
  text: string;
  config: MermaidConfig;
  priority: RenderPriority;
}): RenderRequestHandle {
  const cacheKey = buildCacheKey(text, config);
  const cached = getCachedMermaidResult(cacheKey);
  if (cached) {
    return {
      promise: Promise.resolve(cached),
      promote: () => {},
      cancel: () => {},
    };
  }

  let task = taskByKey.get(cacheKey);
  if (!task) {
    task = {
      cacheKey,
      text,
      config,
      priority,
      started: false,
      listeners: new Set(),
    };
    taskByKey.set(cacheKey, task);
    pendingQueue.push(task);
  } else if (priority === 'high' && task.priority !== 'high') {
    task.priority = 'high';
  }

  let listener: TaskListener | null = null;
  const promise = new Promise<CachedMermaidResult>((resolve, reject) => {
    listener = {resolve, reject};
    task!.listeners.add(listener);
  });

  scheduleDrain();

  return {
    promise,
    promote: () => {
      if (!task || task.started || task.priority === 'high') {
        return;
      }
      task.priority = 'high';
      scheduleDrain();
    },
    cancel: () => {
      if (!task || !listener) {
        return;
      }
      task.listeners.delete(listener);
      listener = null;
      if (!task.started && task.listeners.size === 0) {
        const idx = pendingQueue.indexOf(task);
        if (idx !== -1) {
          pendingQueue.splice(idx, 1);
        }
        taskByKey.delete(task.cacheKey);
        if (pendingQueue.length === 0) {
          clearIdleWait();
        }
      }
    },
  };
}
