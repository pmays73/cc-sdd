import { describe, expect, it } from 'vitest';

type RevisionState = {
  open_blocking_decisions?: string[];
  requirements_revision?: number;
  design_requirements_revision?: number;
  design_revision?: number;
  tasks_requirements_revision?: number;
  tasks_design_revision?: number;
};

function isImplementationBlocked(state: RevisionState): boolean {
  if ((state.open_blocking_decisions?.length ?? 0) > 0) return true;
  if (state.requirements_revision !== undefined
    && (state.design_revision === undefined
      || state.design_requirements_revision !== state.requirements_revision
      || state.tasks_requirements_revision !== state.requirements_revision)) return true;
  return state.design_revision !== undefined
    && state.tasks_design_revision !== state.design_revision;
}

function isTaskGenerationBlocked(state: RevisionState): boolean {
  if ((state.open_blocking_decisions?.length ?? 0) > 0) return true;
  return state.requirements_revision !== undefined
    && (state.design_revision === undefined
      || state.design_requirements_revision !== state.requirements_revision);
}

describe('requirements-analysis state transition fixtures', () => {
  it('does not stale downstream artifacts after read-only analysis', () => {
    const state: RevisionState = {
      requirements_revision: 3,
      design_requirements_revision: 3,
      design_revision: 2,
      tasks_requirements_revision: 3,
      tasks_design_revision: 2,
    };

    // A completed analysis with no applied text edits leaves every revision unchanged.
    expect(isImplementationBlocked(state)).toBe(false);
  });

  it('blocks downstream work for post-draft blockers and exposes the recovery route', () => {
    const ungeneratedDraft: RevisionState & { blocker_source: string } = {
      open_blocking_decisions: ['[HIGH] Clarify the observable signup behavior.'],
      blocker_source: 'unpublished_draft',
    };

    expect(isImplementationBlocked(ungeneratedDraft)).toBe(true);
    // Standalone analysis has no saved draft to inspect and therefore cannot clear it.
    expect(ungeneratedDraft.open_blocking_decisions).toHaveLength(1);
    expect(ungeneratedDraft.blocker_source).toBe('unpublished_draft');
  });

  it('requires design then tasks to catch up after approved requirements change', () => {
    const afterRequirementsEdit: RevisionState = {
      requirements_revision: 4,
      design_requirements_revision: 3,
      design_revision: 2,
      tasks_requirements_revision: 3,
      tasks_design_revision: 2,
    };
    expect(isImplementationBlocked(afterRequirementsEdit)).toBe(true);

    const afterDesignRegeneration: RevisionState = {
      ...afterRequirementsEdit,
      design_requirements_revision: 4,
      design_revision: 3,
    };
    expect(isImplementationBlocked(afterDesignRegeneration)).toBe(true);

    const afterTasksRegeneration: RevisionState = {
      ...afterDesignRegeneration,
      tasks_requirements_revision: 4,
      tasks_design_revision: 3,
    };
    expect(isImplementationBlocked(afterTasksRegeneration)).toBe(false);
  });

  it('blocks implementation when requirements revision exists but design revision is missing', () => {
    expect(isImplementationBlocked({
      requirements_revision: 3,
      design_requirements_revision: 3,
      tasks_requirements_revision: 3,
      tasks_design_revision: 1,
    })).toBe(true);
  });

  it('keeps handwritten legacy specs compatible but requires all stamps once revisions exist', () => {
    expect(isImplementationBlocked({})).toBe(false);
    expect(isImplementationBlocked({
      requirements_revision: 4,
      design_requirements_revision: 4,
      tasks_requirements_revision: 4,
      tasks_design_revision: undefined,
    })).toBe(true);
  });

  it('checks task freshness against a legacy design revision without requirements metadata', () => {
    expect(isImplementationBlocked({
      design_revision: 3,
      tasks_design_revision: undefined,
    })).toBe(true);
    expect(isImplementationBlocked({
      design_revision: 3,
      tasks_design_revision: 2,
    })).toBe(true);
    expect(isImplementationBlocked({
      design_revision: 3,
      tasks_design_revision: 3,
    })).toBe(false);
  });

  it('allows task generation to repair stale or missing task stamps but blocks stale design input', () => {
    expect(isTaskGenerationBlocked({
      design_revision: 2,
      tasks_design_revision: undefined,
    })).toBe(false);
    expect(isTaskGenerationBlocked({
      requirements_revision: 4,
      design_requirements_revision: 3,
      design_revision: 2,
    })).toBe(true);
    expect(isTaskGenerationBlocked({
      requirements_revision: 4,
      design_requirements_revision: 4,
      design_revision: 2,
      tasks_design_revision: 1,
    })).toBe(false);
  });

  it('blocks task generation when design revision is absent despite matching requirements stamp', () => {
    expect(isTaskGenerationBlocked({
      requirements_revision: 2,
      design_requirements_revision: 2,
      design_revision: undefined,
      tasks_design_revision: undefined,
    })).toBe(true);
  });
});
