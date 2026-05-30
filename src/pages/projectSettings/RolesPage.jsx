// feat(pages/projectSettings/RolesPage): view the project permission matrix and create, edit or delete custom roles.
import { useEffect, useRef, useState } from "react";
import PageHead from "../../components/layout/PageHead.jsx";
import Badge from "../../components/ui/Badge.jsx";
import Button from "../../components/ui/Button.jsx";
import ConfirmDialog from "../../components/ui/ConfirmDialog.jsx";
import EmptyState from "../../components/ui/EmptyState.jsx";
import { Icon } from "../../components/ui/Icon.jsx";
import Input from "../../components/ui/Input.jsx";
import SideModal from "../../components/ui/SideModal.jsx";
import Skeleton from "../../components/ui/Skeleton.jsx";
import { useProject } from "../../context/ProjectContext.jsx";
import { useToast } from "../../context/ToastContext.jsx";
import { emptyCopy } from "../../metadata/empty.js";
import { createRole, deleteRole, listRoles, updateRole } from "../../libs/api/projects.js";
import { bindLift, cardRise, fadeUp, useViewEntry } from "../../utils/motion.js";
import { toFieldErrors } from "../../utils/formErrors.js";
import { PERMISSION_GROUPS } from "../../utils/permissionGroups.js";
import { useResource } from "../../utils/useResource.js";
import ProjectSettingsNav from "./components/ProjectSettingsNav.jsx";
import RoleMatrix from "./components/RoleMatrix.jsx";

const blankDraft = { name: "", description: "", permissions: [] };

// Group "Select all" box: shows an indeterminate state when only some of the group's keys are picked.
function SelectAll({ checked, partial, onChange, label }) {
  const ref = useRef(null);
  useEffect(() => {
    if (ref.current) ref.current.indeterminate = partial;
  }, [partial]);
  return (
    <label className="flex cursor-pointer items-center gap-[6px] text-[12.5px] font-normal text-muted">
      <input
        ref={ref}
        type="checkbox"
        className="h-[16px] w-[16px] shrink-0 accent-[color:var(--ember)]"
        checked={checked}
        onChange={onChange}
        aria-label={`Select all ${label}`}
      />
      Select all
    </label>
  );
}

export default function RolesPage() {
  const { projectId, status, can } = useProject();
  const toast = useToast();
  const ready = status === "success";
  const canManage = can("role.manage");

  useViewEntry(
 "roles",
  ({ q, root }) => {
  fadeUp(q(".head__sub"), { y: 8 });
  cardRise(q(".card"), { y: 26, stagger: 0.07 });
  return bindLift(root);
  },
  [ready],
  );

  const roles = useResource(() => listRoles(projectId, { limit: 100 }), [projectId]);
  const rows = roles.data ?? [];

  // editor: null when closed, otherwise { mode: "create" | "edit", role? }.
  const [editor, setEditor] = useState(null);
  const [draft, setDraft] = useState(blankDraft);
  const [fieldErrors, setFieldErrors] = useState({});
  const [formError, setFormError] = useState(null);
  const [saving, setSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);

  const openEditor = (next) => {
  setFieldErrors({});
  setFormError(null);
  setDraft(
  next.mode === "edit"
  ? {
  name: next.role.name,
  description: next.role.description ?? "",
  permissions: [...(next.role.permissions ?? [])],
  }
  : blankDraft,
  );
  setEditor(next);
  };

  const togglePermission = (permission) => {
  setDraft((d) => ({
  ...d,
  permissions: d.permissions.includes(permission)
  ? d.permissions.filter((p) => p !== permission)
  : [...d.permissions, permission],
  }));
  };

  // Adds every key in the group, or removes them all when the group is already full. Keys outside the catalogue are kept.
  const toggleGroup = (keys) => {
  setDraft((d) => {
  const full = keys.every((k) => d.permissions.includes(k));
  return {
  ...d,
  permissions: full
  ? d.permissions.filter((p) => !keys.includes(p))
  : [...d.permissions, ...keys.filter((k) => !d.permissions.includes(k))],
  };
  });
  };

  const save = async (e) => {
  e.preventDefault();
  setSaving(true);
  setFieldErrors({});
  setFormError(null);
  try {
  if (editor.mode === "create") {
  await createRole(projectId, {
  name: draft.name.trim(),
  description: draft.description,
  permissions: draft.permissions,
  });
  } else {
  await updateRole(projectId, editor.role._id, {
  description: draft.description,
  permissions: draft.permissions,
  });
  }
  setEditor(null);
  toast.success("Role saved");
  roles.reload();
  } catch (err) {
  if (err?.status === 422) {
  setFieldErrors(toFieldErrors(err.errors));
  setFormError(err.message);
  } else {
  setFormError(err?.message ?? "Could not save the role.");
  }
  } finally {
  setSaving(false);
  }
  };

  const removeRole = async () => {
  try {
  await deleteRole(projectId, deleteTarget._id);
  toast.success("Role deleted");
  roles.reload();
  } catch (err) {
  if (err?.status === 409) toast.error(err.message);
  throw err;
  }
  };

  const editingSystem = editor?.mode === "edit" && editor.role.isSystem;

  return (
  <>
  <PageHead
  title="Roles"
  sub="Project permissions"
  actions={
  canManage ? (
  <Button variant="ember" icon="plus" onClick={() => openEditor({ mode: "create" })}>
  New role
  </Button>
  ) : null
  }
  />
  <ProjectSettingsNav active="roles" />

  <section className={rows.length && roles.status === "success" ? "min-w-0" : "card p-[22px]"} aria-label="Permission matrix">
  {roles.status === "loading" ? (
  <Skeleton variant="rows" count={6} cols={4} />
  ) : roles.status === "error" ? (
  <EmptyState tone="error" icon="shield" title="Roles could not load" text={roles.error?.message} onRetry={roles.reload} />
  ) : rows.length === 0 ? (
  <EmptyState icon="shield" title={emptyCopy("roles").title} text={emptyCopy("roles").text} />
  ) : (
  <RoleMatrix
  roles={rows}
  canManage={canManage}
  onEdit={(role) => openEditor({ mode: "edit", role })}
  onDelete={(role) => setDeleteTarget(role)}
  />
  )}
  </section>

  <SideModal
  open={Boolean(editor)}
  onClose={() => setEditor(null)}
  title={editor?.mode === "create" ? "New role" : `Edit ${editor?.role?.name ?? "role"}`}
  subtitle={editingSystem ? "System roles are read only." : "Pick what members with this role can do."}
  footer={
  <div className="flex w-full flex-wrap items-center justify-end gap-[10px]">
  {formError ? (
  <p role="alert" className="basis-full text-bad text-[13px] font-semibold">
  {formError}
  </p>
  ) : null}
  <Button variant="ghost" onClick={() => setEditor(null)} className="w760:flex-1">
  {editingSystem ? "Close" : "Cancel"}
  </Button>
  {editingSystem ? null : (
  <Button variant="ember" type="submit" form="role-editor-form" loading={saving} disabled={saving} className="w760:flex-1">
  Save role
  </Button>
  )}
  </div>
  }
  >
  <form id="role-editor-form" noValidate onSubmit={save} className="grid gap-[18px]">
  {editor?.mode === "create" ? (
  <Input
  label="Name"
  value={draft.name}
  onChange={(e) => setDraft((d) => ({ ...d, name: e.target.value }))}
  error={fieldErrors.name}
  hint="Required. Members see this name when they pick a role."
  />
  ) : (
  <p className="flex flex-wrap items-center gap-[8px] text-[14px] text-text min-w-0">
  <span className="text-muted">Name: </span>
  <span className="font-semibold truncate ">{editor?.role?.name}</span>
  {editingSystem ? <Badge tone="plain">System</Badge> : null}
  </p>
  )}
  <Input
  label="Description"
  as="textarea"
  value={draft.description}
  disabled={editingSystem}
  onChange={(e) => setDraft((d) => ({ ...d, description: e.target.value }))}
  error={fieldErrors.description}
  hint="Optional. Explain what this role is for."
  />
  <fieldset className="grid min-w-0 gap-[18px]" disabled={editingSystem}>
  <legend className="mb-[2px] flex items-center gap-[8px] text-[13px] font-semibold text-text">
  <Icon name="shield" cls="text-muted" />
  Permissions
  </legend>
  {PERMISSION_GROUPS.map((group) => {
  const keys = group.items.map((item) => item.key);
  const picked = keys.filter((key) => draft.permissions.includes(key)).length;
  return (
  <fieldset key={group.id} className="grid min-w-0 gap-[2px]">
  <legend className="mb-[2px] flex w-full flex-wrap items-center justify-between gap-x-[12px] gap-y-[4px] border-b border-line pb-[6px] text-[13px] font-semibold text-text">
  <span>
  {group.title} <span className="font-normal text-muted">{picked} of {keys.length}</span>
  </span>
  <SelectAll
  label={group.title}
  checked={picked === keys.length}
  partial={picked > 0 && picked < keys.length}
  onChange={() => toggleGroup(keys)}
  />
  </legend>
  {group.items.map((item) => (
  <label key={item.key} title={item.key} className="flex min-w-0 cursor-pointer items-start gap-[10px] py-[6px]">
  <input
  type="checkbox"
  className="mt-[3px] h-[16px] w-[16px] shrink-0 accent-[color:var(--ember)]"
  checked={draft.permissions.includes(item.key)}
  onChange={() => togglePermission(item.key)}
  />
  <span className="grid min-w-0 gap-[2px]">
  <span className="text-[14px] font-semibold text-text">{item.label}</span>
  <span className="text-[12.5px] text-muted">{item.description}</span>
  </span>
  </label>
  ))}
  </fieldset>
  );
  })}
  </fieldset>
  {fieldErrors.permissions ? (
  <p role="alert" className="text-bad text-[13px] font-semibold">
  {fieldErrors.permissions}
  </p>
  ) : null}
  </form>
  </SideModal>

  <ConfirmDialog
  open={Boolean(deleteTarget)}
  onClose={() => setDeleteTarget(null)}
  title={`Delete ${deleteTarget?.name ?? "role"}?`}
  text="Members who still have this role must be moved to another role first."
  confirmLabel="Delete"
  tone="danger"
  onConfirm={removeRole}
  />
  </>
  );
}
