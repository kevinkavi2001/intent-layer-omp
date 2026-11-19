#!/usr/bin/env node
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import {
  assertDirectory,
  containsChangingStatus,
  createDirectoryInventory,
  DEFAULT_DOCUMENT_OWNERS,
  duplicateContextBackups,
  findProjectRoot,
  hardcodedAbsolutePaths,
  loadIntentLayerConfig,
  nestedOmpBoundaries,
  ompRuleShadowing,
  ownerPathIssues,
  isDeliveryChecklist,
  isOwnedRouter,
  OPTIONAL_DOCUMENT_OWNERS,
  parseRepositoryArguments,
  readGitignore,
  requiredDocumentOwners,
  requiredSurfaceIssues,
  resolveSpecification,
  resolvedDocumentOwner,
  ROOT_CONTEXT_CANDIDATES,
  specificationExecutionHeadings,
  stripRecognizedManagedBlocks,
  toPosix,
  walkFiles,
  withoutFencedBlocks,
} from './common.mjs';

const { target } = parseRepositoryArguments(process.argv.slice(2), 'detect-state.mjs');
assertDirectory(target);
const projectRoot = findProjectRoot(target);

function relative(file) {
  return toPosix(path.relative(target, file));
}

function read(file) {
  try {
    return readFileSync(file, 'utf8');
  } catch {
    return '';
  }
}

function nonEmpty(relativePath) {
  const file = path.join(target, relativePath);
  return existsSync(file) && read(file).trim().length > 0;
}

const inventory = createDirectoryInventory();
const gitignoreRules = readGitignore(projectRoot, target, { inventory });
const allFiles = walkFiles(target, { projectRoot, gitignoreRules, inventory });
const intentConfig = loadIntentLayerConfig(target);
const specification = resolveSpecification(target, intentConfig);
const rootFiles = ROOT_CONTEXT_CANDIDATES.filter(nonEmpty);
const childAgents = allFiles
  .map(relative)
  .filter((file) => file.endsWith('/AGENTS.md') && !file.startsWith('.omp/') && file !== '.codex/AGENTS.md');
const activeFiles = allFiles
  .map(relative)
  .filter(
    (file) =>
      rootFiles.includes(file) ||
      childAgents.includes(file) ||
      file.startsWith('.omp/rules/') ||
      file.startsWith('.omp/commands/'),
  );

const compatibilityRoots = rootFiles.filter((file) => !['.omp/AGENTS.md', '.omp/RULES.md', 'AGENTS.md'].includes(file));
const duplicateBackups = duplicateContextBackups(allFiles.map(relative));
const nestedOmpFiles = nestedOmpBoundaries(target, { projectRoot, gitignoreRules, inventory });
const ruleShadowing = ompRuleShadowing(target);
const statusWarnings = [];
const resolvedOwners = DEFAULT_DOCUMENT_OWNERS.map((owner) => resolvedDocumentOwner(owner, intentConfig));
const resolvedOptionalOwners = OPTIONAL_DOCUMENT_OWNERS.map((owner) =>
  resolvedDocumentOwner(owner, intentConfig),
);
for (const file of allFiles.map(relative)) {
  if (
    resolvedOwners.includes(file) ||
      resolvedOptionalOwners.includes(file) ||
    isDeliveryChecklist(file)
  ) {
    activeFiles.push(file);
  }
}
const documentOwnersPresent = [...resolvedOwners, ...resolvedOptionalOwners].filter(nonEmpty);
const missingDocumentOwners = specification.exists
  ? requiredDocumentOwners(intentConfig)
      .map((owner) => resolvedDocumentOwner(owner, intentConfig))
      .filter((file) => !nonEmpty(file))
  : [];
const specExecutionSections = [];
if (specification.exists) {
  for (const file of specification.canonicalFiles) {
    for (const heading of specificationExecutionHeadings(read(path.join(target, file)))) {
      specExecutionSections.push(`${file}: ${heading}`);
    }
  }
}
for (const file of [
  resolvedDocumentOwner('docs/AGENTS.md', intentConfig),
  resolvedDocumentOwner('docs/DESIGN.md', intentConfig),
  resolvedDocumentOwner('docs/GLOSSARY.md', intentConfig),
  resolvedDocumentOwner('docs/ROADMAP.md', intentConfig),
  resolvedDocumentOwner('docs/RULES.md', intentConfig),
  resolvedDocumentOwner('docs/SESSION_START.md', intentConfig),
  resolvedDocumentOwner('docs/SPEC_INDEX.md', intentConfig),
]) {
  if (
    nonEmpty(file) &&
    containsChangingStatus(read(path.join(target, file)))
  ) {
    statusWarnings.push(file);
  }
}

const hardcodedPaths = [];
for (const file of activeFiles) {
  const rawContent = read(path.join(target, file));
  const content = withoutFencedBlocks(
    file === 'AGENTS.md' ? stripRecognizedManagedBlocks(rawContent) : rawContent,
  );
  const matches = hardcodedAbsolutePaths(content);
  for (const match of matches) hardcodedPaths.push(`${file}: ${match}`);
  if (
    (file === '.omp/AGENTS.md' || file === '.omp/RULES.md' || isOwnedRouter(file, rawContent)) &&
    containsChangingStatus(content)
  ) {
    statusWarnings.push(file);
  }
}

const hasOmpRoot = nonEmpty('.omp/AGENTS.md');
const requiredIssues = [...requiredSurfaceIssues(target, intentConfig, specification.exists), ...ownerPathIssues(target, intentConfig, specification)];
const mechanicalIssues =
  requiredIssues.length +
  duplicateBackups.length +
  nestedOmpFiles.length +
  hardcodedPaths.length +
  missingDocumentOwners.length +
  specExecutionSections.length +
  intentConfig.warnings.length +
  specification.warnings.length +
  ruleShadowing.findings.length +
  ruleShadowing.warnings.length +
  statusWarnings.length;
let state = 'none';
let action = 'Create one compact `.omp/AGENTS.md` root map after identifying canonical truth owners.';
if (rootFiles.length > 0 || childAgents.length > 0) {
  if (!hasOmpRoot) {
    state = 'partial';
    action = 'Reconcile existing guidance into one OMP root map; preserve other roots only as intentional adapters.';
  } else if (mechanicalIssues > 0) {
    state = 'needs-review';
    action =
      missingDocumentOwners.length > 0 || specExecutionSections.length > 0
        ? 'Reconcile spec-first document owners and specification integrity, then perform semantic review.'
        : 'Resolve the reported mechanical risks, then perform a semantic drift review.';
  } else if (compatibilityRoots.length > 0 || nonEmpty('AGENTS.md')) {
    state = 'mixed';
    action = 'Verify explicit canonical ownership across OMP and compatibility roots, then review semantics.';
  } else {
    state = 'structured';
    action = 'Mechanical structure looks viable; semantic review against code and canonical docs is still required.';
  }
}

console.log('=== OMP Intent Layer State ===');
console.log(`target: ${target}`);
console.log(`state: ${state}`);
console.log(`action: ${action}`);
console.log('semantic_review_required: true');
for (const issue of requiredIssues) console.log(`required_surface_issue: ${issue}`);
console.log('');
console.log(`has_omp_root: ${hasOmpRoot}`);
console.log(`has_omp_rules: ${nonEmpty('.omp/RULES.md')}`);
console.log(`root_context_files: ${rootFiles.length}`);
for (const file of rootFiles) console.log(`  - ${file}`);
console.log(`local_agents_nodes: ${childAgents.length}`);
for (const file of childAgents.slice(0, 30)) console.log(`  - ${file}`);
if (childAgents.length > 30) console.log(`  ... ${childAgents.length - 30} more`);
console.log(`duplicate_backup_nodes: ${duplicateBackups.length}`);
for (const file of duplicateBackups) console.log(`  - ${file}`);
console.log(`nested_omp_boundaries: ${nestedOmpFiles.length}`);
for (const file of nestedOmpFiles) console.log(`  - ${file}`);
console.log(`active_omp_agent_directory_source: ${ruleShadowing.source}`);
console.log(`sticky_rule_shadowing_findings: ${ruleShadowing.findings.length}`);
for (const finding of ruleShadowing.findings) console.log(`  - ${finding}`);
console.log(`hardcoded_absolute_paths: ${hardcodedPaths.length}`);
for (const item of hardcodedPaths) console.log(`  - ${item}`);
console.log(`changing_status_in_stable_surfaces: ${statusWarnings.length}`);
for (const file of statusWarnings) console.log(`  - ${file}`);
console.log(`has_canonical_specification: ${specification.exists}`);
console.log(`document_profile: ${intentConfig.documentProfile}`);
console.log(`specification_root: ${specification.rootRelative}`);
console.log(`specification_profile: ${specification.specificationProfile}`);
console.log(`specification_files: ${specification.declaredFiles.length}`);
for (const file of specification.declaredFiles) console.log(`  - ${file}`);
console.log(`specification_integrity_scope: ${specification.integrityScope}`);
console.log('kavash_validation: not_run_by_intent_layer');
console.log(`owner_absence_waivers: ${Object.keys(intentConfig.ownerAbsenceWaivers).length}`);
for (const [owner, reason] of Object.entries(intentConfig.ownerAbsenceWaivers)) {
  console.log(`  - ${owner}: ${reason}`);
}
for (const warning of intentConfig.warnings) console.log(`config_warning: ${warning}`);
for (const warning of specification.warnings) console.log(`specification_warning: ${warning}`);
for (const warning of ruleShadowing.warnings) console.log(`omp_profile_warning: ${warning}`);
console.log(`document_owners_present: ${documentOwnersPresent.length}`);
for (const file of documentOwnersPresent) console.log(`  - ${file}`);
console.log(`missing_spec_first_document_owners: ${missingDocumentOwners.length}`);
for (const file of missingDocumentOwners) console.log(`  - ${file}`);
console.log(`spec_execution_sections: ${specExecutionSections.length}`);
for (const heading of specExecutionSections) console.log(`  - ${heading}`);
console.log('note: absence of mechanical findings does not mean instructions are current or correct.');
