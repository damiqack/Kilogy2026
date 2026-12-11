import { KeyOutlined, LockOutlined } from "@ant-design/icons";
import { Alert, Button, Checkbox, Form, Input } from "antd";
import { useState } from "react";
import { Link, Navigate, useNavigate, useSearchParams } from "react-router-dom";
import hero from "../assets/photos/hero-network.webp";
import { KilogyLogo } from "../components/KilogyLogo";
import { useAuth } from "../data/auth";
import "./sign-in.css";

const LOGIN_KEY = "kilogy.demo.login";
const savedLogin = () => {
  try {
    return localStorage.getItem(LOGIN_KEY) ?? "";
  } catch {
    return "";
  }
};

/** Seeded accounts in the API's development data (services/api/src/accounts/db.ts). */
const DEMO = [
  { username: "superadmin", label: "Super admin" },
  { username: "admin", label: "Admin" },
  { username: "agent", label: "Agent" },
];
const DEMO_PASSWORD = "kilogy-demo";
/** The test-account shortcuts only appear in development (npm run dev), never on the live site. */
const SHOW_TEST_ACCOUNTS = import.meta.env.DEV || import.meta.env.VITE_SHOW_TEST_ACCOUNTS === "true";

/**
 * Staff sign-in at /login, checked by the Kilogy API. Super admins, admins and agents land on the
 * dashboard. Anyone still on a temporary password sets their own first (?step=password).
 * Customers don't need an account: they request quotes from the public site (/quote).
 */
export function SignInPage() {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const { user, ready, signIn, changePassword } = useAuth();
  const [form] = Form.useForm();
  const [pwForm] = Form.useForm();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const next = params.get("next")?.startsWith("/") ? params.get("next")! : "/dashboard";

  if (ready && user && !user.mustChangePassword) return <Navigate to={next} replace />;
  const settingPassword = !!user?.mustChangePassword;

  async function onFinish(values: { identifier: string; password: string; remember?: boolean }) {
    setError(null);
    setLoading(true);
    const result = await signIn(values.identifier, values.password, !!values.remember);
    setLoading(false);
    if (!result.ok) {
      setError(result.error);
      return;
    }
    try {
      if (values.remember) localStorage.setItem(LOGIN_KEY, values.identifier);
      else localStorage.removeItem(LOGIN_KEY);
    } catch {
      /* ignore */
    }
    if (result.mustChangePassword) {
      pwForm.setFieldsValue({ current: values.password });
      return;
    }
    navigate(next, { replace: true });
  }

  async function onSetPassword(v: { current: string; next: string }) {
    setError(null);
    setLoading(true);
    const r = await changePassword(v.current, v.next);
    setLoading(false);
    if (!r.ok) setError(r.error);
    else navigate(next, { replace: true });
  }

  return (
    <div className="si">
      <aside className="si-art" style={{ backgroundImage: `url(${hero})` }}>
        <Link to="/" aria-label="Kilogy home page"><KilogyLogo onDark height={36} /></Link>
        <div>
          <h2>Kilogy staff access</h2>
          <p>Sign in to manage quotes, shipments, carriers, payments and reports.</p>
        </div>
      </aside>

      <main className="si-main">
        <div className="si-card">
          <Link to="/" className="si-back">← Back to home</Link>
          {settingPassword ? (
            <>
              <span className="si-eyebrow"><KeyOutlined /> First sign-in</span>
              <h1>Set your password</h1>
              <p className="si-lead">Hi {user!.name.split(" ")[0]}, you signed in with a temporary password. Choose your own to continue.</p>
              {error && <Alert type="error" showIcon title={error} style={{ marginBottom: 16 }} />}
              <Form form={pwForm} layout="vertical" requiredMark={false} onFinish={onSetPassword}>
                <Form.Item label="Temporary password" name="current" rules={[{ required: true, message: "Enter the temporary password you were given" }]}>
                  <Input.Password size="large" autoComplete="current-password" />
                </Form.Item>
                <Form.Item label="New password" name="next" extra="At least 10 characters, with a letter and a number."
                  rules={[{ required: true, message: "Choose a new password" }, { min: 10, message: "Use at least 10 characters" },
                    { pattern: /(?=.*[A-Za-z])(?=.*\d)/, message: "Use at least one letter and one number" }]}>
                  <Input.Password size="large" autoComplete="new-password" />
                </Form.Item>
                <Form.Item label="Confirm new password" name="confirm" dependencies={["next"]}
                  rules={[{ required: true, message: "Confirm the new password" },
                    ({ getFieldValue }) => ({ validator: (_, v) => (!v || v === getFieldValue("next") ? Promise.resolve() : Promise.reject(new Error("Passwords don't match"))) })]}>
                  <Input.Password size="large" autoComplete="new-password" />
                </Form.Item>
                <Button type="primary" htmlType="submit" size="large" block loading={loading}>Save password and continue</Button>
              </Form>
            </>
          ) : (
            <>
              <span className="si-eyebrow"><LockOutlined /> Kilogy staff</span>
              <h1>Sign in</h1>
              <p className="si-lead">Use the username or email and password from your super admin.</p>

              {error && <Alert type="error" showIcon title={error} style={{ marginBottom: 16 }} />}

              <Form form={form} layout="vertical" requiredMark={false} onFinish={onFinish} initialValues={{ identifier: savedLogin(), remember: true }}>
                <Form.Item label="Username or email" name="identifier" rules={[{ required: true, message: "Enter your username or email" }]}>
                  <Input size="large" placeholder="e.g. jsmith or you@kilogy.co" autoComplete="username" />
                </Form.Item>
                <Form.Item label="Password" name="password" rules={[{ required: true, message: "Enter your password" }]}>
                  <Input.Password size="large" autoComplete="current-password" />
                </Form.Item>
                <Form.Item name="remember" valuePropName="checked" style={{ marginBottom: 12 }}>
                  <Checkbox>Keep me signed in on this device</Checkbox>
                </Form.Item>
                <Button type="primary" htmlType="submit" size="large" block loading={loading}>Sign in</Button>
              </Form>

              {SHOW_TEST_ACCOUNTS && <div className="si-demo">
                <b>Test accounts</b>
                <span>Password for each: <code>{DEMO_PASSWORD}</code></span>
                <div className="si-demo-btns">
                  {DEMO.map((a) => (
                    <Button key={a.username} size="small" onClick={() => { form.setFieldsValue({ identifier: a.username, password: DEMO_PASSWORD }); setError(null); }}>
                      Use {a.label.toLowerCase()} account
                    </Button>
                  ))}
                </div>
              </div>}

              <p className="si-footer-link">No account? Ask a super admin to create one for you. Shipping with Kilogy? <Link to="/quote">Request a quote</Link></p>
            </>
          )}
        </div>
      </main>
    </div>
  );
}
