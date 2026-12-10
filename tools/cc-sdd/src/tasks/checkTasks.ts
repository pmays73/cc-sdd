import { readFile } from 'node:fs/promises';
import path from 'node:path';

export type TaskDiagnostic = {
  line: number;
  severity: 'error' | 'warning';
  message: string;
};

type Task = {
  id?: string;
  line: number;
  indent: number;
  parallel: boolean;
  optional: boolean;
  ignoreAnnotations?: boolean;
  boundaries: string[];
  dependencies: { id: string; line: number }[];
};

type TaskGraphReport = {
  diagnostics: TaskDiagnostic[];
  checkboxTaskCount: number;
  numberedTaskCount: number;
  explicitDependencyCount: number;
};

type Fence = {
  marker: '`' | '~';
  length: number;
  startLine: number;
};

const taskLinePattern = /^(\s*)[-*+]\s+\[([^\]\r\n]+)\](\*)?(?=\s|$)\s*(.*)$/u;
const conventionalTaskStates = new Set([' ', 'x', 'o', '-']);
const checkboxStateSegmenter = new Intl.Segmenter(undefined, { granularity: 'grapheme' });
const taskIdPattern = String.raw`\d+[a-z]?(?:\.\d+[a-z]?)*`;
const validTaskIdPattern = new RegExp(`^${taskIdPattern}$`, 'i');
const dependsAnnotationPattern = /_Depends\s*:\s*([^_\r\n]*)(_|$)/gi;
const boundaryMarkerPattern = /_Boundary\s*:/gi;
const taskHeadingPattern = new RegExp(`^#{1,6}\\s+(${taskIdPattern})\\.(?:\\s+|$)`, 'i');

const findFencedCodeDelimiter = (line: string, lineNumber: number): Fence | undefined => {
  const match = line.match(/^\s*(`{3,}|~{3,})(.*)$/);
  if (!match) return undefined;
  return {
    marker: match[1][0] as Fence['marker'],
    length: match[1].length,
    startLine: lineNumber,
  };
};

const getImmediateParentId = (id: string): string | undefined => {
  const lastSeparator = id.lastIndexOf('.');
  return lastSeparator < 0 ? undefined : id.slice(0, lastSeparator);
};

const normalizeTaskId = (id: string): string => id.toLowerCase();

const isSingleGrapheme = (value: string): boolean => {
  const segments = checkboxStateSegmenter.segment(value)[Symbol.iterator]();
  const first = segments.next();
  return !first.done && segments.next().done === true;
};

const normalizeMarkdownReferenceLabel = (label: string): string => label.trim().replace(/\s+/g, ' ').toLowerCase();

const collectMarkdownReferenceLabels = (contents: string): Set<string> => {
  const labels = new Set<string>();
  const lines = contents.replace(/^\uFEFF/, '').split(/\r?\n/);
  let fence: Fence | undefined;
  for (const line of lines) {
    if (fence) {
      if (isClosingFence(line, fence)) fence = undefined;
      continue;
    }
    const openingFence = findFencedCodeDelimiter(line, 0);
    if (openingFence) {
      fence = openingFence;
      continue;
    }
    const definition = line.match(/^\s{0,3}\[([^\]\r\n]+)\]:/);
    if (definition) labels.add(normalizeMarkdownReferenceLabel(definition[1]));
  }
  return labels;
};

const isStandaloneMarkdownReference = (text: string, labels: Set<string>): boolean => {
  const reference = text.trim().match(/^\[([^\]\r\n]+)\](?:\s*\[([^\]\r\n]*)\])?$/);
  if (!reference) return false;
  const label = normalizeMarkdownReferenceLabel(reference[2] || reference[1]);
  return labels.has(label);
};

const isClosingFence = (line: string, fence: Fence): boolean => {
  const trimmed = line.trimStart();
  let markerCount = 0;
  while (trimmed[markerCount] === fence.marker) markerCount += 1;
  return markerCount >= fence.length && trimmed.slice(markerCount).trim() === '';
};

const numberedTaskPattern = new RegExp(
  `^(${taskIdPattern})(\\*)?(?:\\.(?=\\s|$|\\(P\\)))?(?:\\s*(\\(P\\))?)?(?:\\s+(.*)|$)`,
  'i',
);

const parseTaskText = (
  text: string,
): { id?: string; optional: boolean; description: string; malformedId?: string } => {
  const trimmed = text.trim();
  const numbered = trimmed.match(numberedTaskPattern);

  if (numbered) {
    const id = numbered[1];
    const optional = numbered[2] === '*';
    const parallel = numbered[3]?.toUpperCase() === '(P)';
    const description = numbered[4] ?? '';
    return {
      id,
      optional,
      description: parallel ? `(P)${description ? ` ${description}` : ''}` : description,
    };
  }

  const taskToken = trimmed.match(/^\S+/)?.[0];
  if (taskToken && /^(?:\d+\.|[A-Za-z]+\.\d)/.test(taskToken)) {
    return {
      optional: false,
      description: trimmed,
      malformedId: taskToken,
    };
  }

  return { optional: false, description: trimmed };
};

const parseAnnotationValues = (
  line: string,
  lineNumber: number,
  owner: Task,
  addDiagnostic: (line: number, severity: TaskDiagnostic['severity'], message: string) => void,
): number => {
  let dependencyCount = 0;
  const dependsAnnotations = Array.from(line.matchAll(dependsAnnotationPattern));
  const hasDependsMarker = /_Depends\s*:/i.test(line);
  if (hasDependsMarker && dependsAnnotations.length === 0) {
    addDiagnostic(lineNumber, 'error', 'malformed _Depends:_ annotation; expected _Depends: 1.2, 2.3_');
  }
  for (const annotation of dependsAnnotations) {
    if (annotation[2] !== '_') {
      addDiagnostic(lineNumber, 'error', 'malformed _Depends:_ annotation; expected _Depends: 1.2, 2.3_');
      continue;
    }

    const references = annotation[1].split(',').map((reference) => reference.trim()).filter(Boolean);
    if (references.length === 0) {
      addDiagnostic(lineNumber, 'error', '_Depends: must name at least one task ID');
      continue;
    }
    for (const dependencyId of references) {
      dependencyCount += 1;
      if (!validTaskIdPattern.test(dependencyId)) {
        addDiagnostic(lineNumber, 'error', `malformed dependency task ID "${dependencyId}"`);
      } else {
        owner.dependencies.push({ id: dependencyId, line: lineNumber });
      }
    }
  }

  const boundaryMarkers = Array.from(line.matchAll(boundaryMarkerPattern));
  for (const marker of boundaryMarkers) {
    const valueStart = marker.index! + marker[0].length;
    let closingDelimiter = -1;
    for (let cursor = valueStart; cursor < line.length; cursor += 1) {
      if (line[cursor] !== '_') continue;
      const next = line[cursor + 1];
      if (next === undefined || /[\s.,;:)]/.test(next)) {
        closingDelimiter = cursor;
        break;
      }
    }
    if (closingDelimiter < 0) {
      addDiagnostic(lineNumber, 'error', 'malformed _Boundary:_ annotation; expected _Boundary: ComponentName_');
      continue;
    }

    const boundaries = line.slice(valueStart, closingDelimiter).split(',').map((boundary) => boundary.trim()).filter(Boolean);
    if (boundaries.length === 0) {
      addDiagnostic(lineNumber, 'error', '_Boundary: must name at least one component');
    } else {
      owner.boundaries.push(...boundaries);
    }
  }
  return dependencyCount;
};

const analyzeTaskGraph = (contents: string): TaskGraphReport => {
  const diagnostics: TaskDiagnostic[] = [];
  const tasks: Task[] = [];
  const taskStack: Task[] = [];
  const idCounts = new Map<string, Task[]>();
  const markdownReferenceLabels = collectMarkdownReferenceLabels(contents);
  let fence: Fence | undefined;
  let checkboxTaskCount = 0;
  let numberedTaskCount = 0;
  let explicitDependencyCount = 0;

  const addDiagnostic = (line: number, severity: TaskDiagnostic['severity'], message: string) => {
    diagnostics.push({ line, severity, message });
  };
  const addTask = (task: Task) => {
    tasks.push(task);
    taskStack.push(task);
    if (task.id) {
      numberedTaskCount += 1;
      const key = normalizeTaskId(task.id);
      const matchingTasks = idCounts.get(key) ?? [];
      matchingTasks.push(task);
      idCounts.set(key, matchingTasks);
    }
  };

  const lines = contents.replace(/^\uFEFF/, '').split(/\r?\n/);
  for (let index = 0; index < lines.length; index += 1) {
    const lineNumber = index + 1;
    const line = lines[index];

    if (fence) {
      if (isClosingFence(line, fence)) fence = undefined;
      continue;
    }
    const openingFence = findFencedCodeDelimiter(line, lineNumber);
    if (openingFence) {
      fence = openingFence;
      continue;
    }

    const headingMatch = line.match(taskHeadingPattern);
    if (/^\s{0,3}#{1,6}(?:\s|$)/.test(line)) {
      taskStack.length = 0;
      if (headingMatch) {
        const id = headingMatch[1];
        addTask({
          id,
          line: lineNumber,
          indent: -1,
          parallel: false,
          optional: false,
          boundaries: [],
          dependencies: [],
        });
      }
      continue;
    }

    const taskMatch = line.match(taskLinePattern);
    if (taskMatch) {
      const [, indentation, checkboxState, checkboxOptionalMarker, taskText] = taskMatch;
      if (!isSingleGrapheme(checkboxState)) continue;
      if (isStandaloneMarkdownReference(taskText, markdownReferenceLabels)) continue;
      checkboxTaskCount += 1;
      if (!conventionalTaskStates.has(checkboxState.toLowerCase())) {
        addDiagnostic(
          lineNumber,
          'warning',
          `non-standard checkbox state ${JSON.stringify(checkboxState)}; accepted, but expected blank, x/X, o/O, or -`,
        );
      }
      const indent = indentation.replace(/\t/g, '  ').length;
      while (taskStack.length > 0 && taskStack[taskStack.length - 1].indent >= indent) taskStack.pop();

      const parsed = parseTaskText(taskText);
      if (!parsed.description && !parsed.id) {
        addDiagnostic(lineNumber, 'error', 'checkbox task is empty');
        continue;
      }
      if (parsed.id && !parsed.description) {
        addDiagnostic(lineNumber, 'error', `task "${parsed.id}" has no description`);
        continue;
      }
      if (parsed.malformedId) {
        addDiagnostic(
          lineNumber,
          'error',
          `malformed task ID "${parsed.malformedId}"; expected dot-separated numeric segments, each with an optional single-letter suffix (for example "1.2" or "1.2a")`,
        );
        addTask({
          line: lineNumber,
          indent,
          parallel: false,
          optional: checkboxOptionalMarker !== undefined,
          boundaries: [],
          dependencies: [],
          ignoreAnnotations: true,
        });
        continue;
      }

      const task: Task = {
        id: parsed.id,
        line: lineNumber,
        indent,
        parallel: /^\(P\)/i.test(parsed.description),
        optional: checkboxOptionalMarker !== undefined || parsed.optional,
        boundaries: [],
        dependencies: [],
      };
      addTask(task);
      explicitDependencyCount += parseAnnotationValues(line, lineNumber, task, addDiagnostic);
      continue;
    }

    const hasAnnotation = /_(?:Depends|Boundary)\s*:/i.test(line);
    if (!hasAnnotation) continue;

    const indent = line.match(/^\s*/)?.[0].replace(/\t/g, '  ').length ?? 0;
    while (taskStack.length > 0 && taskStack[taskStack.length - 1].indent >= indent) taskStack.pop();
    const owner = taskStack[taskStack.length - 1];
    // Annotation-shaped prose outside a task detail block (for example in
    // Notes or a legend) is documentation, not task metadata.
    if (!owner || owner.ignoreAnnotations) continue;
    explicitDependencyCount += parseAnnotationValues(line, lineNumber, owner, addDiagnostic);
  }

  if (fence) {
    addDiagnostic(fence.startLine, 'error', `unclosed ${fence.marker.repeat(fence.length)} fenced code block`);
  }

  if (checkboxTaskCount === 0) {
    addDiagnostic(1, 'error', 'no Markdown checkbox tasks found');
  }

  for (const occurrences of idCounts.values()) {
    for (const duplicate of occurrences.slice(1)) {
      addDiagnostic(
        duplicate.line,
        'error',
        `duplicate task ID "${duplicate.id}" (first declared on line ${occurrences[0].line})`,
      );
    }
  }

  const firstTaskForId = (id: string): Task | undefined => idCounts.get(normalizeTaskId(id))?.[0];
  const isEffectivelyOptional = (task: Task): boolean => {
    if (task.optional) return true;
    let current: Task | undefined = task;
    const visited = new Set<string>();
    while (current?.id && !visited.has(normalizeTaskId(current.id))) {
      if (current.optional) return true;
      visited.add(normalizeTaskId(current.id));
      const parentId = getImmediateParentId(current.id);
      current = parentId ? firstTaskForId(parentId) : undefined;
    }
    return false;
  };

  for (const task of tasks) {
    if (task.id) {
      const parentId = getImmediateParentId(task.id);
      if (parentId && !idCounts.has(normalizeTaskId(parentId))) {
        addDiagnostic(task.line, 'error', `task "${task.id}" has no parent task "${parentId}"`);
      }
    }

    if (task.parallel && task.boundaries.length === 0) {
      addDiagnostic(
        task.line,
        'warning',
        `parallel task "${task.id}" has no _Boundary:_ annotation; parallel-scope overlap cannot be checked`,
      );
    }

    for (const dependency of task.dependencies) {
      if (task.id && normalizeTaskId(dependency.id) === normalizeTaskId(task.id)) {
        addDiagnostic(dependency.line, 'error', `task "${task.id}" cannot depend on itself`);
        continue;
      }

      const target = firstTaskForId(dependency.id);
      if (!target) {
        const ownerLabel = task.id ? `task "${task.id}"` : 'unnumbered task';
        addDiagnostic(dependency.line, 'error', `${ownerLabel} depends on unknown task "${dependency.id}"`);
        continue;
      }

      if (isEffectivelyOptional(target) && !isEffectivelyOptional(task)) {
        const ownerLabel = task.id ? `required task "${task.id}"` : 'required task';
        addDiagnostic(
          dependency.line,
          'error',
          `${ownerLabel} cannot depend on optional task "${dependency.id}"`,
        );
      }
    }
  }

  const byId = new Map<string, Task>();
  for (const task of tasks) {
    if (task.id && !byId.has(normalizeTaskId(task.id))) byId.set(normalizeTaskId(task.id), task);
  }
  const hasDependencyPath = (startId: string, targetId: string): boolean => {
    const normalizedTargetId = normalizeTaskId(targetId);
    const pending = [normalizeTaskId(startId)];
    const visited = new Set<string>();
    while (pending.length > 0) {
      const currentId = pending.pop()!;
      if (currentId === normalizedTargetId) return true;
      if (visited.has(currentId)) continue;
      visited.add(currentId);
      for (const dependency of byId.get(currentId)?.dependencies ?? []) {
        const dependencyId = normalizeTaskId(dependency.id);
        if (byId.has(dependencyId) && !visited.has(dependencyId)) pending.push(dependencyId);
      }
    }
    return false;
  };

  const parallelTasks = tasks.filter((task) => task.id && task.parallel && task.boundaries.length > 0);
  for (let left = 0; left < parallelTasks.length; left += 1) {
    for (let right = left + 1; right < parallelTasks.length; right += 1) {
      const first = parallelTasks[left];
      const second = parallelTasks[right];
      if (
        first.id &&
        second.id &&
        (hasDependencyPath(first.id, second.id) || hasDependencyPath(second.id, first.id))
      ) {
        continue;
      }
      const firstBoundaries = new Set(first.boundaries.map((boundary) => boundary.toLowerCase()));
      for (const boundary of second.boundaries) {
        if (firstBoundaries.has(boundary.toLowerCase())) {
          addDiagnostic(
            second.line,
            'warning',
            `parallel tasks "${first.id}" and "${second.id}" share _Boundary: ${boundary}_`,
          );
        }
      }
    }
  }

  const visited = new Set<string>();
  const visiting = new Set<string>();
  const reportedCycles = new Set<string>();
  const visit = (task: Task, stack: string[], viaLine?: number) => {
    if (!task.id) return;
    const taskKey = normalizeTaskId(task.id);
    if (visiting.has(taskKey)) {
      const cycleStart = stack.findIndex((id) => normalizeTaskId(id) === taskKey);
      const cycle = [...stack.slice(cycleStart), task.id];
      const cycleKey = [...new Set(cycle.slice(0, -1).map(normalizeTaskId))].sort().join(',');
      if (!reportedCycles.has(cycleKey)) {
        reportedCycles.add(cycleKey);
        addDiagnostic(viaLine ?? task.line, 'error', `dependency cycle detected: ${cycle.join(' -> ')}`);
      }
      return;
    }
    if (visited.has(taskKey)) return;
    visiting.add(taskKey);
    for (const dependency of task.dependencies) {
      const dependencyId = normalizeTaskId(dependency.id);
      if (dependencyId === taskKey) continue;
      const target = byId.get(dependencyId);
      if (target) visit(target, [...stack, task.id], dependency.line);
    }
    visiting.delete(taskKey);
    visited.add(taskKey);
  };
  for (const task of tasks) visit(task, []);

  return {
    diagnostics: diagnostics.sort(
      (left, right) => left.line - right.line || left.severity.localeCompare(right.severity),
    ),
    checkboxTaskCount,
    numberedTaskCount,
    explicitDependencyCount,
  };
};

export const checkTaskGraph = (contents: string): TaskDiagnostic[] => analyzeTaskGraph(contents).diagnostics;

export const runTaskGraphCheck = async (
  filePath: string,
  io: { log: (message: string) => void; error: (message: string) => void },
): Promise<number> => {
  let contents: string;
  try {
    contents = await readFile(filePath, 'utf8');
  } catch (error) {
    const reason = error instanceof Error ? error.message : String(error);
    io.error(`${filePath}:1: error: unable to read tasks file: ${reason}`);
    return 1;
  }

  const report = analyzeTaskGraph(contents);
  const errorCount = report.diagnostics.filter((diagnostic) => diagnostic.severity === 'error').length;
  const warningCount = report.diagnostics.filter((diagnostic) => diagnostic.severity === 'warning').length;
  for (const diagnostic of report.diagnostics) {
    const formatted = `${path.normalize(filePath)}:${diagnostic.line}: ${diagnostic.severity}: ${diagnostic.message}`;
    if (diagnostic.severity === 'error') io.error(formatted);
    else io.log(formatted);
  }

  const edgesLabel =
    report.explicitDependencyCount > 0
      ? `${report.explicitDependencyCount} explicit dependency reference(s)`
      : 'no explicit dependency edges found';
  io.log(
    `Checked ${report.checkboxTaskCount} checkbox task item(s), ${report.numberedTaskCount} numbered task ID(s); ${edgesLabel}.`,
  );
  if (errorCount > 0) {
    io.log(`Task check failed: ${errorCount} error(s), ${warningCount} warning(s).`);
    return 1;
  }
  io.log(`Task check passed: ${warningCount} warning(s).`);
  return 0;
};
