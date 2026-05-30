// Client catalogue of the 27 project role permission keys, grouped for display. Mirrors DEFAULT_PROJECT_ROLE_PERMISSIONS on the server; order inside a group runs weakest to strongest.
export const PERMISSION_GROUPS = [
  {
    id: "project",
    title: "Project",
    items: [
      { key: "project.view", label: "View project", description: "Open the project and see its basic details." },
      { key: "project.manage", label: "Manage project settings", description: "Rename, archive and change project settings." },
    ],
  },
  {
    id: "issues",
    title: "Issues",
    items: [
      { key: "issue.view", label: "View issues", description: "See issues, their fields and history." },
      { key: "issue.create", label: "Create issues", description: "Raise new issues." },
      { key: "issue.comment", label: "Comment", description: "Add comments to issues." },
      { key: "issue.edit", label: "Edit issues", description: "Change fields, assignee and description." },
      { key: "issue.transition", label: "Move issues", description: "Change an issue's status through the workflow." },
      { key: "issue.link", label: "Link issues", description: "Connect issues to each other." },
      { key: "attachment.manage", label: "Manage attachments", description: "Upload and remove files on issues." },
      { key: "worklog.manage", label: "Log work", description: "Add and edit time logged on issues." },
      { key: "label.create", label: "Create labels", description: "Add new labels for tagging issues." },
      { key: "component.manage", label: "Manage components", description: "Create and edit project components." },
      { key: "issue.delete", label: "Delete issues", description: "Permanently remove issues." },
    ],
  },
  {
    id: "planning",
    title: "Board, sprints and releases",
    items: [
      { key: "rank.manage", label: "Reorder backlog", description: "Drag issues to change their priority order." },
      { key: "board.manage", label: "Manage boards", description: "Configure board columns and filters." },
      { key: "sprint.manage", label: "Manage sprints", description: "Create, start and complete sprints." },
      { key: "release.manage", label: "Manage releases", description: "Create versions and mark them shipped." },
    ],
  },
  {
    id: "wiki",
    title: "Wiki",
    items: [
      { key: "wiki.view", label: "Read wiki", description: "Read the project's wiki pages." },
      { key: "wiki.edit", label: "Edit wiki", description: "Create and edit wiki pages." },
    ],
  },
  {
    id: "reports",
    title: "Reports and filters",
    items: [
      { key: "report.view", label: "View reports", description: "See charts and project reports." },
      { key: "saved_filter.manage", label: "Save filters", description: "Create and share saved issue filters." },
    ],
  },
  {
    id: "team",
    title: "Team and access",
    items: [
      { key: "member.manage", label: "Manage members", description: "Add, remove and change members' roles." },
      { key: "role.manage", label: "Manage roles", description: "Create and edit roles on this page." },
      { key: "workflow.manage", label: "Manage workflows", description: "Change statuses and transitions." },
      { key: "audit.view", label: "View audit log", description: "See who changed what in the project." },
    ],
  },
  {
    id: "automation",
    title: "Automation and integrations",
    items: [
      { key: "automation.manage", label: "Manage automation", description: "Create and edit automation rules." },
      { key: "webhook.manage", label: "Manage webhooks", description: "Send project events to other services." },
    ],
  },
];

const LABELS = new Map(PERMISSION_GROUPS.flatMap((g) => g.items.map((i) => [i.key, i.label])));

export const permissionLabel = (key) => LABELS.get(key) ?? key;
