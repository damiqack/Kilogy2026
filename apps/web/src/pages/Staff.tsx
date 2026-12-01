import { CopyOutlined, MoreOutlined, PlusOutlined, ReloadOutlined, SearchOutlined } from "@ant-design/icons";
import { Alert, App, AutoComplete, Avatar, Button, Card, Col, Dropdown, Empty, Form, Input, Modal, Radio, Row, Segmented, Select, Space, Table, Tag } from "antd";
import { useCallback, useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { Indicator, type Tone } from "../components/Indicator";
import { PageHeader } from "../components/PageHeader";
import { moduleLabel, ROLE_HELP, ROLE_LABEL, type Role } from "../data/access";
import { initials, useAuth, type StaffUser } from "../data/auth";
import { timeAgo } from "../data/insights";
import "./staff.css";

const TABS = [
  { value: "all", label: "All staff" },
  { value: "security", label: "Security and access" },
  { value: "departments", label: "Departments" },
  { value: "invitations", label: "Invitations" },
];
const STATUS_TONE: Record<StaffUser["status"], Tone> = { active: "success", invited: "info", suspended: "error" };
const STATUS_LABEL: Record<StaffUser["status"], string> = { active: "Active", invited: "Invited", suspended: "Suspended" };
const fmt = (iso: string | null) => (iso ? new Date(iso).toLocaleString("en-CA", { month: "short", day: "numeric", year: "numeric", hour: "numeric", minute: "2-digit" }) : "Never");

/** Readable temporary password for the "New staff member" form; the API generates one if left blank. */
function suggestPassword() {
  const letters = "abcdefghjkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ", digits = "23456789", all = letters + digits;
  const pick = (s: string) => s[crypto.getRandomValues(new Uint32Array(1))[0] % s.length];
  const chars = [pick(letters), pick(digits), ...Array.from({ length: 10 }, () => pick(all))];
  return chars.sort(() => (crypto.getRandomValues(new Uint8Array(1))[0] > 127 ? 1 : -1)).join("");
}

interface Editing { mode: "new" | "edit"; user?: StaffUser }

/** Manage staff at /staff (super admins): accounts, temporary passwords, departments and invitations. */
export function StaffPage() {
  const { call, user: me } = useAuth();
  const { message, modal } = App.useApp();
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const tab = TABS.some((t) => t.value === params.get("tab")) ? params.get("tab")! : "all";
  const [staff, setStaff] = useState<StaffUser[] | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [q, setQ] = useState("");
  const [roleFilter, setRoleFilter] = useState<Role | "all">("all");
  const [editing, setEditing] = useState<Editing | null>(null);
  const [secret, setSecret] = useState<{ user: StaffUser; password: string; isNew: boolean } | null>(null);

  const load = useCallback(() => {
    call<{ staff: StaffUser[] }>("/v1/staff").then((r) => { setStaff(r.staff); setLoadError(null); }).catch((e) => setLoadError(e.message));
  }, [call]);
  useEffect(load, [load]);

  const list = staff ?? [];
  const invited = list.filter((u) => u.status === "invited");
  const departments = useMemo(() => [...new Set(list.map((u) => u.department).filter(Boolean))].sort(), [list]);
  const shown = list.filter((u) => (roleFilter === "all" || u.role === roleFilter)
    && (!q || `${u.name} ${u.username} ${u.email} ${u.department} ${u.title}`.toLowerCase().includes(q.toLowerCase())));
  const replace = (u: StaffUser) => setStaff((s) => (s ?? []).map((x) => (x.id === u.id ? u : x)));

  const resetPassword = (u: StaffUser) => modal.confirm({
    title: `Reset ${u.name}'s password?`,
    content: "They'll get a new temporary password, be signed out everywhere and set their own password at their next sign-in.",
    okText: "Reset password",
    onOk: async () => {
      try {
        const r = await call<{ user: StaffUser; tempPassword: string }>(`/v1/staff/${u.id}/reset-password`, { method: "POST" });
        replace(r.user);
        setSecret({ user: r.user, password: r.tempPassword, isNew: false });
      } catch (e) { message.error((e as Error).message); }
    },
  });

  const setStatus = async (u: StaffUser, status: "active" | "suspended") => {
    try {
      const r = await call<{ user: StaffUser }>(`/v1/staff/${u.id}`, { method: "PATCH", body: { status } });
      replace(r.user);
      message.success(status === "suspended" ? `${u.name} is suspended and signed out` : `${u.name} can sign in again`);
    } catch (e) { message.error((e as Error).message); }
  };

  const remove = (u: StaffUser) => modal.confirm({
    title: u.status === "invited" ? `Cancel ${u.name}'s invitation?` : `Delete ${u.name}'s account?`,
    content: "Their account is removed and they can no longer sign in. This can't be undone.",
    okText: u.status === "invited" ? "Cancel invitation" : "Delete account",
    okButtonProps: { danger: true },
    onOk: async () => {
      try {
        await call(`/v1/staff/${u.id}`, { method: "DELETE" });
        setStaff((s) => (s ?? []).filter((x) => x.id !== u.id));
        message.success(u.status === "invited" ? "Invitation cancelled" : "Account deleted");
      } catch (e) { message.error((e as Error).message); }
    },
  });

  const actions = (u: StaffUser) => {
    const self = u.id === me?.id;
    return (
      <Dropdown trigger={["click"]} menu={{
        items: [
          { key: "edit", label: "Edit details" },
          ...(u.role !== "super_admin" ? [{ key: "access", label: "Manage access" }] : []),
          { key: "reset", label: u.status === "invited" ? "New temporary password" : "Reset password" },
          ...(!self && u.status !== "invited" ? [{ key: "status", label: u.status === "suspended" ? "Reactivate" : "Suspend" }] : []),
          ...(!self ? [{ type: "divider" as const }, { key: "delete", label: u.status === "invited" ? "Cancel invitation" : "Delete account", danger: true }] : []),
        ],
        onClick: ({ key }) => {
          if (key === "edit") setEditing({ mode: "edit", user: u });
          if (key === "access") navigate(`/access?tab=people&user=${u.id}`);
          if (key === "reset") resetPassword(u);
          if (key === "status") setStatus(u, u.status === "suspended" ? "active" : "suspended");
          if (key === "delete") remove(u);
        },
      }}>
        <Button type="text" icon={<MoreOutlined />} aria-label={`Actions for ${u.name}`} />
      </Dropdown>
    );
  };

  const person = (u: StaffUser) => (
    <span className="kstaff-person">
      <Avatar size={30} className={`kstaff-av is-${u.role}`}>{initials(u.name)}</Avatar>
      <span><b>{u.name}{u.id === me?.id && <Tag style={{ marginLeft: 6 }}>You</Tag>}</b><small>@{u.username}</small></span>
    </span>
  );
  const roleTag = (r: Role) => <span className={`kstaff-role is-${r}`}>{ROLE_LABEL[r]}</span>;

  const allStaff = (
    <>
      <div className="kfilters-controls" style={{ marginBottom: 12 }}>
        <Input className="kfilters-search" allowClear prefix={<SearchOutlined />} placeholder="Name, username, email or department" aria-label="Filter staff by text" value={q} onChange={(e) => setQ(e.target.value)} />
        <Select aria-label="User type" value={roleFilter} onChange={setRoleFilter} style={{ width: 180 }}
          options={[{ value: "all", label: "All user types" }, ...(["super_admin", "admin", "agent"] as Role[]).map((r) => ({ value: r, label: ROLE_LABEL[r] }))]} />
      </div>
      <Table<StaffUser> rowKey="id" size="small" dataSource={shown} loading={!staff && !loadError} pagination={false} scroll={{ x: 960 }}
        locale={{ emptyText: <Empty description="No staff match these filters" /> }}
        columns={[
          { title: "Name", key: "name", sorter: (a, b) => a.name.localeCompare(b.name), render: (_, u) => person(u) },
          { title: "Email", dataIndex: "email" },
          { title: "User type", dataIndex: "role", render: roleTag },
          { title: "Department", dataIndex: "department", render: (v: string) => v || "—" },
          { title: "Business address", dataIndex: "businessAddress", render: (v: string) => v || "—", ellipsis: true },
          { title: "Status", dataIndex: "status", render: (v: StaffUser["status"]) => <Indicator tone={STATUS_TONE[v]}>{STATUS_LABEL[v]}</Indicator> },
          { title: "Last sign-in", dataIndex: "lastSignInAt", sorter: (a, b) => (a.lastSignInAt ?? "").localeCompare(b.lastSignInAt ?? ""), render: (v: string | null) => (v ? timeAgo(v) : "Never") },
          { title: "", key: "act", width: 48, render: (_, u) => actions(u) },
        ]} />
    </>
  );

  const security = (
    <Table<StaffUser> rowKey="id" size="small" dataSource={list} pagination={false} scroll={{ x: 960 }}
      columns={[
        { title: "Name", key: "name", render: (_, u) => person(u) },
        { title: "User type", dataIndex: "role", render: roleTag },
        { title: "Access", key: "access", render: (_, u) => (u.role === "super_admin" ? "Everything" : u.customPermissions
          ? <Tag color="purple">Custom · {Object.keys(u.permissions).length} modules</Tag>
          : `${ROLE_LABEL[u.role]} defaults · ${Object.keys(u.permissions).length} modules`) },
        { title: "Password", key: "pw", render: (_, u) => (u.mustChangePassword ? <Indicator tone="warning">Temporary</Indicator> : <Indicator tone="success">Set by them</Indicator>) },
        { title: "Two-step verification", dataIndex: "twoFactor", render: (v: boolean) => (v ? <Indicator tone="success">On</Indicator> : <Indicator tone="neutral">Off</Indicator>) },
        { title: "Last sign-in", key: "last", render: (_, u) => (u.signIns[0] ? <span>{fmt(u.signIns[0].at)}<br /><small className="ktiny">{u.signIns[0].device}</small></span> : "Never") },
        { title: "", key: "go", render: (_, u) => (u.role !== "super_admin" ? <Link to={`/access?tab=people&user=${u.id}`}>Manage access</Link> : null) },
      ]} />
  );

  const deptGroups = [...departments, ""].map((d) => ({ name: d, people: list.filter((u) => u.department === d) })).filter((g) => g.people.length);
  const departmentsView = (
    <div className="kstaff-depts">
      {deptGroups.map((g) => (
        <Card key={g.name || "none"} size="small" title={<span>{g.name || "No department"} <span className="ktiny">· {g.people.length} {g.people.length === 1 ? "person" : "people"}</span></span>}>
          <ul>
            {g.people.map((u) => <li key={u.id}>{person(u)}{roleTag(u.role)}</li>)}
          </ul>
        </Card>
      ))}
    </div>
  );

  const invitations = invited.length ? (
    <Table<StaffUser> rowKey="id" size="small" dataSource={invited} pagination={false} scroll={{ x: 800 }}
      columns={[
        { title: "Name", key: "name", render: (_, u) => person(u) },
        { title: "Email", dataIndex: "email" },
        { title: "User type", dataIndex: "role", render: roleTag },
        { title: "Invited", dataIndex: "createdAt", render: (v: string) => fmt(v) },
        { title: "Invited by", dataIndex: "createdBy", render: (v: string | null) => list.find((x) => x.id === v)?.name ?? "—" },
        { title: "", key: "act", render: (_, u) => (
          <Space>
            <Button size="small" icon={<ReloadOutlined />} onClick={() => resetPassword(u)}>New temporary password</Button>
            <Button size="small" danger onClick={() => remove(u)}>Cancel</Button>
          </Space>
        ) },
      ]} />
  ) : <Empty description="No pending invitations. New staff appear here until they sign in and set their own password." />;

  return (
    <>
      <PageHeader title="Manage staff" subtitle="Create accounts with a temporary password, organize departments and see who has signed in."
        extra={<Button type="primary" icon={<PlusOutlined />} onClick={() => setEditing({ mode: "new" })}>New staff member</Button>} />
      {loadError && <Alert type="error" showIcon title={loadError} style={{ marginBottom: 12 }} action={<Button size="small" onClick={load}>Try again</Button>} />}
      <Segmented aria-label="Staff view" style={{ marginBottom: 12 }} value={tab} onChange={(v) => setParams(v === "all" ? {} : { tab: String(v) }, { replace: true })}
        options={TABS.map((t) => ({ value: t.value, label: t.value === "all" ? `${t.label} (${list.length})` : t.value === "invitations" ? `${t.label} (${invited.length})` : t.value === "departments" ? `${t.label} (${departments.length})` : t.label }))} />
      <Card size="small">
        {tab === "all" && allStaff}
        {tab === "security" && security}
        {tab === "departments" && departmentsView}
        {tab === "invitations" && invitations}
      </Card>

      <StaffForm editing={editing} departments={departments} onClose={() => setEditing(null)}
        onSaved={(u, password) => {
          setEditing(null);
          if (password) { setStaff((s) => [...(s ?? []), u]); setSecret({ user: u, password, isNew: true }); }
          else { replace(u); message.success("Details saved"); }
        }} />

      <Modal open={!!secret} title={secret?.isNew ? `${secret.user.name} can now sign in` : "New temporary password"} onCancel={() => setSecret(null)}
        footer={<Button type="primary" onClick={() => setSecret(null)}>Done</Button>}>
        {secret && (
          <div className="kstaff-secret">
            <p>Share these details with {secret.user.name.split(" ")[0]} privately. The password works once: they'll choose their own at their first sign-in.</p>
            <dl>
              <dt>Sign-in page</dt><dd className="mono">{window.location.origin}/login</dd>
              <dt>Username</dt><dd className="mono">{secret.user.username}</dd>
              <dt>Temporary password</dt>
              <dd><span className="mono kstaff-pw">{secret.password}</span>
                <Button size="small" icon={<CopyOutlined />} onClick={() => navigator.clipboard.writeText(secret.password).then(() => message.success("Copied"), () => message.info("Select the password and copy it"))}>Copy</Button></dd>
            </dl>
            <Alert type="warning" showIcon title="This password isn't shown again. Reset it from the staff list if it's lost." />
          </div>
        )}
      </Modal>
    </>
  );
}

function StaffForm({ editing, departments, onClose, onSaved }: { editing: Editing | null; departments: string[]; onClose: () => void; onSaved: (u: StaffUser, password?: string) => void }) {
  const { call, user: me } = useAuth();
  const [form] = Form.useForm();
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const isNew = editing?.mode === "new";
  const role: Role = Form.useWatch("role", form) ?? "agent";

  useEffect(() => {
    if (!editing) return;
    setError(null);
    form.resetFields();
    form.setFieldsValue(isNew ? { role: "agent", tempPassword: suggestPassword() } : editing.user);
  }, [editing, isNew, form]);

  async function save(v: Record<string, string>) {
    setSaving(true);
    setError(null);
    try {
      if (isNew) {
        const r = await call<{ user: StaffUser; tempPassword: string }>("/v1/staff", { body: v });
        onSaved(r.user, r.tempPassword);
      } else {
        const { username: _u, tempPassword: _t, ...patch } = v;
        const r = await call<{ user: StaffUser }>(`/v1/staff/${editing!.user!.id}`, { method: "PATCH", body: patch });
        onSaved(r.user);
      }
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setSaving(false);
    }
  }

  const self = editing?.user?.id === me?.id;
  return (
    <Modal open={!!editing} title={isNew ? "New staff member" : `Edit ${editing?.user?.name}`} onCancel={onClose} width={640}
      okText={isNew ? "Create account" : "Save"} confirmLoading={saving} onOk={() => form.submit()} destroyOnHidden>
      {error && <Alert type="error" showIcon title={error} style={{ marginBottom: 12 }} />}
      <Form form={form} layout="vertical" requiredMark="optional" onFinish={save}>
        <Row gutter={12}>
          <Col xs={24} md={12}>
            <Form.Item label="Username" name="username" rules={[{ required: true, message: "Choose a username" }, { pattern: /^[a-z0-9._-]{3,32}$/, message: "3–32 lowercase letters, numbers, dots, dashes or underscores" }]}
              extra={isNew ? "Used to sign in. Can't be changed later." : undefined}>
              <Input disabled={!isNew} autoComplete="off" />
            </Form.Item>
          </Col>
          <Col xs={24} md={12}><Form.Item label="Name" name="name" rules={[{ required: true, message: "Enter their name" }]}><Input autoComplete="off" /></Form.Item></Col>
          <Col xs={24} md={12}><Form.Item label="Email address" name="email" rules={[{ required: true, message: "Enter their email" }, { type: "email", message: "Enter a valid email" }]}><Input autoComplete="off" /></Form.Item></Col>
          <Col xs={24} md={12}><Form.Item label="Phone" name="phone"><Input autoComplete="off" /></Form.Item></Col>
          <Col span={24}><Form.Item label="Business address" name="businessAddress"><Input.TextArea rows={2} placeholder="Street, city, province or state, postal code, country" /></Form.Item></Col>
          <Col xs={24} md={12}>
            <Form.Item label="Department" name="department">
              <AutoComplete options={departments.map((d) => ({ value: d }))} placeholder="e.g. Operations" filterOption={(i, o) => !!o?.value.toLowerCase().includes(i.toLowerCase())} />
            </Form.Item>
          </Col>
          <Col xs={24} md={12}><Form.Item label="Job title" name="title"><Input /></Form.Item></Col>
          <Col span={24}>
            <Form.Item label="User type" name="role" extra={ROLE_HELP[role]} rules={[{ required: true }]}>
              <Radio.Group disabled={self} optionType="button" buttonStyle="solid"
                options={(["agent", "admin", "super_admin"] as Role[]).map((r) => ({ value: r, label: ROLE_LABEL[r] }))} />
            </Form.Item>
          </Col>
          {isNew && (
            <Col span={24}>
              <Form.Item label="Temporary password" required extra="They'll use this once, then choose their own. At least 10 characters with a letter and a number.">
                <Space.Compact style={{ width: "100%" }}>
                  <Form.Item name="tempPassword" noStyle rules={[{ required: true, message: "Set a temporary password" }, { min: 10, message: "At least 10 characters" }, { pattern: /(?=.*[A-Za-z])(?=.*\d)/, message: "Include a letter and a number" }]}>
                    <Input className="mono" aria-label="Temporary password" />
                  </Form.Item>
                  <Button icon={<ReloadOutlined />} onClick={() => form.setFieldValue("tempPassword", suggestPassword())}>Generate</Button>
                </Space.Compact>
              </Form.Item>
            </Col>
          )}
        </Row>
        {!isNew && editing?.user && editing.user.role !== "super_admin" && (
          <p className="ktiny">Access: {editing.user.customPermissions ? "custom" : `${ROLE_LABEL[editing.user.role]} defaults`} ({Object.keys(editing.user.permissions).map(moduleLabel).join(", ") || "none"}). Change it on <Link to={`/access?tab=people&user=${editing.user.id}`}>Access control</Link>.</p>
        )}
      </Form>
    </Modal>
  );
}
