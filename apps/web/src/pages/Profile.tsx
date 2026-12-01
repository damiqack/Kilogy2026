import { LogoutOutlined, SafetyCertificateOutlined } from "@ant-design/icons";
import { App, Avatar, Button, Card, Col, Form, Input, Row, Select, Switch, Table, Tabs, Tag } from "antd";
import { useNavigate, useSearchParams } from "react-router-dom";
import { PageHeader } from "../components/PageHeader";
import { ACTION_LABEL, MODULES, ROLE_HELP } from "../data/access";
import { initials, useAuth, type NotificationKey, type StaffUser } from "../data/auth";
import "./profile.css";

const TIME_ZONES = ["America/Vancouver", "America/Los_Angeles", "America/Edmonton", "America/Toronto", "America/Halifax", "Europe/London", "Africa/Lagos", "Africa/Kinshasa", "Africa/Nairobi"];
const NOTIFICATIONS: { key: NotificationKey; label: string; help: string }[] = [
  { key: "exceptions", label: "Shipment exceptions", help: "A shipment is held, damaged or returned." },
  { key: "delayRisk", label: "Delay risk alerts", help: "The routing engine predicts a late delivery." },
  { key: "integrationErrors", label: "Carrier integration errors", help: "A carrier API fails or rejects requests." },
  { key: "weeklySummary", label: "Weekly summary email", help: "Volumes, spend and on-time rate every Monday." },
];
const TABS = ["details", "security", "notifications", "access"];
const fmt = (iso: string, withTime = true) =>
  new Date(iso).toLocaleString("en-US", { month: "short", day: "numeric", year: "numeric", ...(withTime ? { hour: "numeric", minute: "2-digit" } : {}) });

/** The signed-in staff member's own profile: details, password, notifications and what they can access. */
export function ProfilePage() {
  const { user, signedInAt, history, signOut, updateProfile, changePassword } = useAuth();
  const { message } = App.useApp();
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const [pwForm] = Form.useForm();
  if (!user) return null;
  const tab = TABS.includes(params.get("tab") ?? "") ? params.get("tab")! : "details";
  const save = async (patch: Partial<StaffUser>, ok = "Profile saved") => {
    const r = await updateProfile(patch);
    if (r.ok) message.success(ok);
    else message.error(r.error);
  };

  const details = (
    <Form layout="vertical" initialValues={user} onFinish={(v: Partial<StaffUser>) => save(v)} className="kprof-form">
      <Row gutter={16}>
        <Col xs={24} md={12}><Form.Item label="Username" extra="Usernames can't be changed."><Input value={user.username} disabled /></Form.Item></Col>
        <Col xs={24} md={12}><Form.Item label="Name" name="name" rules={[{ required: true, message: "Enter your name" }]}><Input autoComplete="name" /></Form.Item></Col>
        <Col xs={24} md={12}><Form.Item label="Email address" name="email" rules={[{ required: true, message: "Enter your email" }, { type: "email", message: "Enter a valid email" }]}><Input autoComplete="email" /></Form.Item></Col>
        <Col xs={24} md={12}><Form.Item label="Phone" name="phone"><Input autoComplete="tel" /></Form.Item></Col>
        <Col span={24}><Form.Item label="Business address" name="businessAddress"><Input.TextArea rows={2} autoComplete="street-address" /></Form.Item></Col>
        <Col xs={24} md={12}><Form.Item label="Job title" name="title"><Input /></Form.Item></Col>
        <Col xs={24} md={6}><Form.Item label="Time zone" name="timeZone"><Select showSearch options={TIME_ZONES.map((z) => ({ value: z, label: z.replace("_", " ") }))} /></Form.Item></Col>
        <Col xs={24} md={6}><Form.Item label="Language" name="language"><Select options={[{ value: "en", label: "English" }, { value: "fr", label: "Français" }]} /></Form.Item></Col>
      </Row>
      <Button type="primary" htmlType="submit">Save changes</Button>
    </Form>
  );

  const security = (
    <div className="kprof-stack">
      <section>
        <h3>Change password</h3>
        <Form form={pwForm} layout="vertical" style={{ maxWidth: 420 }} onFinish={async (v: { current: string; next: string }) => {
          const r = await changePassword(v.current, v.next);
          if (r.ok) { message.success("Password changed. Other devices are signed out."); pwForm.resetFields(); }
          else pwForm.setFields([{ name: "current", errors: [r.error] }]);
        }}>
          <Form.Item label="Current password" name="current" rules={[{ required: true, message: "Enter your current password" }]}><Input.Password autoComplete="current-password" /></Form.Item>
          <Form.Item label="New password" name="next" extra="At least 10 characters, with a letter and a number."
            rules={[{ required: true, message: "Enter a new password" }, { min: 10, message: "Use at least 10 characters" }, { pattern: /(?=.*[A-Za-z])(?=.*\d)/, message: "Use at least one letter and one number" }]}><Input.Password autoComplete="new-password" /></Form.Item>
          <Form.Item label="Confirm new password" name="confirm" dependencies={["next"]} rules={[{ required: true, message: "Confirm the new password" },
            ({ getFieldValue }) => ({ validator: (_, v) => (!v || v === getFieldValue("next") ? Promise.resolve() : Promise.reject(new Error("Passwords don't match"))) })]}>
            <Input.Password autoComplete="new-password" />
          </Form.Item>
          <Button htmlType="submit">Update password</Button>
        </Form>
      </section>
      <section className="kprof-row">
        <div>
          <h3><SafetyCertificateOutlined /> Two-step verification</h3>
          <p>Ask for a code from an authenticator app at each sign-in. Recommended for super admins and admins.</p>
        </div>
        <Switch aria-label="Two-step verification" checked={user.twoFactor} onChange={(v) => save({ twoFactor: v }, v ? "Two-step verification on" : "Two-step verification off")} />
      </section>
      <section>
        <h3>Recent sign-ins</h3>
        <Table size="small" pagination={false} rowKey={(r) => r.at} dataSource={history}
          columns={[
            { title: "When", dataIndex: "at", render: (v: string) => fmt(v) },
            { title: "Device", dataIndex: "device" },
            { title: "", key: "now", align: "right", render: (_, r) => (signedInAt && Math.abs(new Date(r.at).getTime() - new Date(signedInAt).getTime()) < 60_000 ? <Tag color="blue">This session</Tag> : null) },
          ]} />
      </section>
    </div>
  );

  const notifications = (
    <ul className="kprof-switches">
      {NOTIFICATIONS.map((n) => (
        <li key={n.key}>
          <div><b>{n.label}</b><span>{n.help}</span></div>
          <Switch aria-label={n.label} checked={user.notifications[n.key]} onChange={(v) => save({ notifications: { ...user.notifications, [n.key]: v } }, "Notifications saved")} />
        </li>
      ))}
    </ul>
  );

  const allowed = MODULES.filter((m) => user.permissions[m.id]?.length);
  const access = (
    <div className="kprof-stack">
      <section>
        <h3>{user.roleLabel}{user.customPermissions && " · custom access"}</h3>
        <p>{ROLE_HELP[user.role]}</p>
        <Table size="small" pagination={false} rowKey="id" dataSource={allowed}
          columns={[
            { title: "Module", dataIndex: "label", render: (v: string) => <strong>{v}</strong> },
            { title: "You can", key: "acts", render: (_, m) => user.permissions[m.id]!.map((a) => <Tag key={a}>{ACTION_LABEL[a]}</Tag>) },
          ]} />
        {user.role !== "super_admin" && <p className="kprof-note">Need more access? Ask a super admin to change it on the Access control page.</p>}
      </section>
    </div>
  );

  return (
    <>
      <PageHeader title="Your profile" subtitle="Personal details, security, notifications and what you can access." />
      <Row gutter={[16, 16]} align="top">
        <Col xs={24} lg={8} xl={7}>
          <Card className="kprof-card">
            <Avatar size={72} className={`kprof-av is-${user.role}`}>{initials(user.name)}</Avatar>
            <h2>{user.name}</h2>
            <p className="kprof-title">@{user.username}{user.title ? ` · ${user.title}` : ""}</p>
            <span className={`kprof-role is-${user.role}`}>{user.roleLabel}</span>
            <dl>
              <dt>Email</dt><dd>{user.email}</dd>
              {user.department && <><dt>Department</dt><dd>{user.department}</dd></>}
              {user.businessAddress && <><dt>Business address</dt><dd>{user.businessAddress}</dd></>}
              <dt>Member since</dt><dd>{fmt(user.createdAt, false)}</dd>
              {signedInAt && <><dt>Signed in</dt><dd>{fmt(signedInAt)}</dd></>}
            </dl>
            <Button block icon={<LogoutOutlined />} onClick={() => { signOut(); message.info("Signed out"); navigate("/login"); }}>Sign out</Button>
          </Card>
        </Col>
        <Col xs={24} lg={16} xl={17}>
          <Card>
            <Tabs activeKey={tab} onChange={(k) => setParams(k === "details" ? {} : { tab: k }, { replace: true })}
              items={[
                { key: "details", label: "Details", children: details },
                { key: "security", label: "Security", children: security },
                { key: "notifications", label: "Notifications", children: notifications },
                { key: "access", label: "Access", children: access },
              ]} />
          </Card>
        </Col>
      </Row>
    </>
  );
}
