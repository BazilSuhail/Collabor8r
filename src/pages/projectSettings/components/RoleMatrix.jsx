// feat(pages/projectSettings/components/RoleMatrix): one sub table per permission group. Small screens list the roles that hold each permission instead of a wide table.
import Button from "../../../components/ui/Button.jsx";
import Dropdown from "../../../components/ui/Dropdown.jsx";
import { Icon } from "../../../components/ui/Icon.jsx";
import { PERMISSION_GROUPS } from "../../../utils/permissionGroups.js";

const CHIP = "inline-flex items-center justify-center w-[22px] h-[22px] rounded-full bg-good/15 text-good";

function RoleActions({ role, onEdit, onDelete }) {
  return (
    <Dropdown
      label={`Actions for ${role.name}`}
      items={[
        { id: "edit", label: "Edit permissions", icon: "pen", onSelect: () => onEdit?.(role) },
        ...(role.isSystem
          ? []
          : [{ id: "delete", label: "Delete role", icon: "trash", danger: true, onSelect: () => onDelete?.(role) }]),
      ]}
      trigger={(triggerProps) => (
        <Button iconOnly variant="ghost" size="sm" icon="more" aria-label={`Actions for ${role.name}`} {...triggerProps} />
      )}
    />
  );
}

export default function RoleMatrix({ roles, canManage, onEdit, onDelete }) {
  const known = new Set(PERMISSION_GROUPS.flatMap((g) => g.items.map((i) => i.key)));
  const extra = [...new Set(roles.flatMap((r) => r.permissions ?? []))].filter((k) => !known.has(k)).sort();
  const groups = extra.length
    ? [...PERMISSION_GROUPS, { id: "other", title: "Other", items: extra.map((key) => ({ key, label: key, description: "" })) }]
    : PERMISSION_GROUPS;
  const holds = (role, key) => (role.permissions ?? []).includes(key);

  return (
    <div className="grid min-w-0 gap-[var(--gap)]">
      <div className="flex flex-wrap items-center justify-between gap-[10px]">
        <h2 className="[font:600_18px_var(--display)] text-text">Roles</h2>
        <p className="inline-flex items-center gap-[6px] text-[12.5px] text-muted">
          <span className={CHIP} aria-hidden="true">
            <Icon name="check" cls="w-[14px] h-[14px]" />
          </span>
          Granted
        </p>
      </div>

      <ul className="grid min-w-0 gap-[10px] sm:grid-cols-2 xl:grid-cols-3" aria-label="Roles">
        {roles.map((role) => (
          <li key={role._id} className="card flex min-w-0 items-start justify-between gap-[10px] p-[14px]">
            <div className="min-w-0">
              <p className="flex min-w-0 items-center gap-[6px] text-[14px] font-semibold text-text">
                {role.isSystem ? <Icon name="lock" cls="shrink-0 text-faint" label="System role" /> : null}
                <span className="truncate">{role.name}</span>
              </p>
              {role.description ? <p className="mt-[4px] line-clamp-2 text-[12.5px] text-muted">{role.description}</p> : null}
              <p className="mt-[6px] text-[12px] text-faint">{(role.permissions ?? []).length} permissions</p>
            </div>
            {canManage ? <RoleActions role={role} onEdit={onEdit} onDelete={onDelete} /> : null}
          </li>
        ))}
      </ul>

      {groups.map((group) => (
        <section key={group.id} className="card min-w-0 p-[16px]" aria-labelledby={`perm-${group.id}`}>
          <h3 id={`perm-${group.id}`} className="mb-[10px] text-[12px] font-bold uppercase tracking-[0.06em] text-muted">
            {group.title}
          </h3>

          <div className="hidden md:block">
            <table className="w-full table-fixed text-[13.5px]">
              <caption className="sr-only">{group.title} permissions by role</caption>
              <colgroup>
                <col className="w-[38%]" />
                {roles.map((role) => (
                  <col key={role._id} />
                ))}
              </colgroup>
              <thead>
                <tr className="border-b border-line-2">
                  <th scope="col" className="py-[8px] pr-[8px] text-left text-[12px] font-semibold text-muted">
                    Permission
                  </th>
                  {roles.map((role) => (
                    <th key={role._id} scope="col" className="px-[4px] py-[8px] text-center text-[12px] font-semibold break-words text-text">
                      {role.name}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {group.items.map((item) => (
                  <tr key={item.key} className="border-b border-line-2 last:border-0">
                    <th scope="row" className="py-[10px] pr-[8px] text-left align-top font-normal">
                      <span className="block break-words font-semibold text-text">{item.label}</span>
                      {item.description ? <span className="block text-[12.5px] text-muted">{item.description}</span> : null}
                    </th>
                    {roles.map((role) => (
                      <td key={role._id} className="py-[10px] text-center align-middle">
                        {holds(role, item.key) ? (
                          <span className={CHIP}>
                            <Icon name="check" cls="w-[14px] h-[14px]" />
                            <span className="sr-only">{role.name}: granted</span>
                          </span>
                        ) : (
                          <span className="sr-only">{role.name}: not granted</span>
                        )}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <ul className="grid gap-[14px] md:hidden">
            {group.items.map((item) => {
              const holders = roles.filter((r) => holds(r, item.key));
              return (
                <li key={item.key} className="min-w-0">
                  <p className="break-words font-semibold text-text">{item.label}</p>
                  {item.description ? <p className="text-[12.5px] text-muted">{item.description}</p> : null}
                  <div className="mt-[6px] flex flex-wrap gap-[6px]">
                    {holders.length ? (
                      holders.map((r) => (
                        <span key={r._id} className="rounded-full bg-good/15 px-[8px] py-[2px] text-[12px] font-semibold text-good">
                          {r.name}
                        </span>
                      ))
                    ) : (
                      <span className="text-[12.5px] text-faint">No role has this</span>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        </section>
      ))}
    </div>
  );
}
