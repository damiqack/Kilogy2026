import { LockOutlined } from "@ant-design/icons";
import { Alert, App, Button, Card, Checkbox, Empty, Segmented, Select, Space, Switch, Table } from "antd";
import { useCallback, useEffect, useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { PageHeader } from "../components/PageHeader";
import { ACTION_LABEL, ACTIONS, ASSIGNABLE, MODULES, moduleLabel, ROLE_HELP, ROLE_LABEL, type Action, type ModuleId, type PermissionSet } from "../data/access";
import { useAuth, type StaffUser } from "../data/auth";
import "./staff.css";

type RoleKey = "admin" | "agent";

/** Module × action checkboxes. Ticking any action also ticks View; unticking View clears the row. */
function Matrix({ value, onChange, disabled }: { value: PermissionSet; onChange: (p: PermissionSet) => void; disabled?: boolean }) {
  const toggle = (m: ModuleId, a: Action, on: boolean) => {
    const cur = new Set(value[m] ?? []);
    if (on) { cur.add(a); cur.add("view"); } else if (a === "view") cur.clear(); else cur.delete(a);
    const next = { ...value, [m]: ACTIONS.filter((x) => cur.has(x)) };
    if (!next[m]!.length) delete next[m];
    onChange(next);
  };
  const rows = ASSIGNABLE.map((id) => ({ id, label: moduleLabel(id) }));
  return (
    <Table className="kaccess-matrix" rowKey="id" size="small" pagination={false} dataSource={rows} scroll={{ x: 640 }}
      columns={[
        { title: "Module", dataIndex: "label", render: (v: string) => <strong>{v}</strong> },
        ...ACTIONS.map((a) => ({
          title: ACTION_LABEL[a], key: a,
          render: (_: unknown, r: { id: ModuleId; label: string }) => (
            <Checkbox disabled={disabled} checked={!!value[r.id]?.includes(a)} onChange={(e) => toggle(r.id, a, e.target.checked)}
              aria-label={`${ACTION_LABEL[a]} ${r.label}`} />
          ),
        })),
      ]} />
  );
}

const same = (a: PermissionSet, b: PermissionSet) => JSON.stringify(a) === JSON.stringify(b);

/** Access control at /access (super admins): what admins and agents can do, by role or per person. */
export function AccessPage() {
  const { call } = useAuth();
  const { message } = App.useApp();
  const [params, setParams] = useSearchParams();
  const tab = params.get("tab") === "agent" ? "agent" : params.get("tab") === "people" ? "people" : "admin";
  const [roles, setRoles] = useState<Record<RoleKey, PermissionSet> | null>(null);
  const [draft, setDraft] = useState<Record<RoleKey, PermissionSet> | null>(null);
  const [staff, setStaff] = useState<StaffUser[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const load = useCallback(() => {
    Promise.all([call<{ roleDefaults: Record<RoleKey, PermissionSet> }>("/v1/access"), call<{ staff: StaffUser[] }>("/v1/staff")])
      .then(([a, s]) => { setRoles(a.roleDefaults); setDraft(a.roleDefaults); setStaff(s.staff); setError(null); })
      .catch((e) => setError(e.message));
  }, [call]);
  useEffect(load, [load]);

  const people = staff.filter((u) => u.role !== "super_admin");
  const selectedId = params.get("user") ?? people[0]?.id;
  const person = people.find((u) => u.id === selectedId);
  const [personDraft, setPersonDraft] = useState<{ custom: boolean; perms: PermissionSet } | null>(null);
  useEffect(() => {
    if (person) setPersonDraft({ custom: person.customPermissions, perms: person.permissions });
  }, [person]);

  async function saveRole(role: RoleKey) {
    setSaving(true);
    try {
      const r = await call<{ permissions: PermissionSet }>(`/v1/access/roles/${role}`, { method: "PUT", body: { permissions: draft![role] } });
      setRoles((x) => ({ ...x!, [role]: r.permissions }));
      setDraft((x) => ({ ...x!, [role]: r.permissions }));
      message.success(`${ROLE_LABEL[role]} access saved. It applies the next time each ${ROLE_LABEL[role].toLowerCase()} loads a page.`);
      load();
    } catch (e) { message.error((e as Error).message); } finally { setSaving(false); }
  }

  async function savePerson() {
    if (!person || !personDraft) return;
    setSaving(true);
    try {
      const r = await call<{ user: StaffUser }>(`/v1/staff/${person.id}`, { method: "PATCH", body: { permissions: personDraft.custom ? personDraft.perms : null } });
      setStaff((s) => s.map((u) => (u.id === r.user.id ? r.user : u)));
      message.success(`Access saved for ${person.name}`);
    } catch (e) { message.error((e as Error).message); } finally { setSaving(false); }
  }

  const superOnly = useMemo(() => MODULES.filter((m) => "superOnly" in m).map((m) => m.label).join(", "), []);
  const roleCount = (role: RoleKey) => people.filter((u) => u.role === role && !u.customPermissions).length;

  const roleView = (role: RoleKey) => draft && (
    <>
      <div className="kaccess-bar">
        <div><b>{ROLE_LABEL[role]}</b> · {ROLE_HELP[role]} <span className="ktiny">Applies to {roleCount(role)} {roleCount(role) === 1 ? "person" : "people"} using the role's access.</span></div>
        <Space>
          <Button disabled={same(draft[role], roles![role])} onClick={() => setDraft((x) => ({ ...x!, [role]: roles![role] }))}>Undo changes</Button>
          <Button type="primary" loading={saving} disabled={same(draft[role], roles![role])} onClick={() => saveRole(role)}>Save {ROLE_LABEL[role].toLowerCase()} access</Button>
        </Space>
      </div>
      <Matrix value={draft[role]} onChange={(p) => setDraft((x) => ({ ...x!, [role]: p }))} />
    </>
  );

  const peopleView = people.length ? (
    <>
      <div className="kaccess-bar">
        <Select aria-label="Staff member" style={{ minWidth: 280 }} value={person?.id} onChange={(v) => setParams({ tab: "people", user: v }, { replace: true })}
          options={people.map((u) => ({ value: u.id, label: `${u.name} (@${u.username}) · ${ROLE_LABEL[u.role]}` }))} />
        {person && personDraft && (
          <Space wrap>
            <label style={{ display: "inline-flex", gap: 8, alignItems: "center" }}>
              <Switch checked={personDraft.custom} onChange={(v) => setPersonDraft({ custom: v, perms: v ? personDraft.perms : roles![person.role as RoleKey] })} aria-label="Give this person their own access" />
              Own access instead of the {ROLE_LABEL[person.role].toLowerCase()} role's
            </label>
            <Button type="primary" loading={saving} onClick={savePerson}>Save access</Button>
          </Space>
        )}
      </div>
      {person && personDraft && (
        <Matrix value={personDraft.custom ? personDraft.perms : roles![person.role as RoleKey]} disabled={!personDraft.custom}
          onChange={(p) => setPersonDraft({ custom: true, perms: p })} />
      )}
    </>
  ) : <Empty description={<>No admins or agents yet. <Link to="/staff">Create staff</Link> first.</>} />;

  return (
    <>
      <PageHeader title="Access control" subtitle="Choose what admins and agents can view, create, edit, approve and delete in each module." />
      {error && <Alert type="error" showIcon title={error} style={{ marginBottom: 12 }} action={<Button size="small" onClick={load}>Try again</Button>} />}
      <Segmented aria-label="Access view" style={{ marginBottom: 12 }} value={tab} onChange={(v) => setParams(v === "admin" ? {} : { tab: String(v) }, { replace: true })}
        options={[{ value: "admin", label: "Admin role" }, { value: "agent", label: "Agent role" }, { value: "people", label: "Individual staff" }]} />
      <Card size="small" loading={!draft && !error}>
        {tab === "people" ? peopleView : roleView(tab)}
        <p className="kaccess-locked"><LockOutlined /> Only super admins can use {superOnly}. Super admins always have every permission.</p>
      </Card>
    </>
  );
}
