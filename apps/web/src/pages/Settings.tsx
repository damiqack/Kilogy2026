import { Alert, App, Button, Card, Col, Form, Input, Row, Select, Switch } from "antd";
import { useEffect, useState } from "react";
import { PageHeader } from "../components/PageHeader";
import { COUNTRIES } from "../config/reference";
import { useAuth } from "../data/auth";
import { useStore } from "../data/store";
import { USD_TO_CAD } from "../lib/money";

interface Company {
  legalName: string; platformName: string; email: string; phone: string; website: string;
  address: { line1: string; line2: string; city: string; region: string; postalCode: string; country: string };
}

/** The company profile (legal name and business address), saved in the API. */
function CompanyCard() {
  const { call, can } = useAuth();
  const { message } = App.useApp();
  const [form] = Form.useForm<Company>();
  const [company, setCompany] = useState<Company | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const editable = can("settings", "edit");

  useEffect(() => {
    call<{ company: Company }>("/v1/settings/company").then((r) => { setCompany(r.company); form.setFieldsValue(r.company); }).catch((e) => setError(e.message));
  }, [call, form]);

  async function save(v: Company) {
    setSaving(true);
    try {
      const r = await call<{ company: Company }>("/v1/settings/company", { method: "PUT", body: { ...company, ...v, address: { ...company!.address, ...v.address } } });
      setCompany(r.company);
      message.success("Company details saved");
    } catch (e) { message.error((e as Error).message); } finally { setSaving(false); }
  }

  const missing = company && !company.address.line1;
  return (
    <Card size="small" title="Company" loading={!company && !error}>
      {error && <Alert type="error" showIcon title={error} />}
      {missing && <Alert type="warning" showIcon style={{ marginBottom: 12 }} title="The company's business address isn't set yet." />}
      {company && (
        <Form form={form} layout="vertical" disabled={!editable} onFinish={save} requiredMark="optional">
          <Row gutter={12}>
            <Col xs={24} md={12}><Form.Item label="Legal name" name="legalName" rules={[{ required: true, message: "Enter the legal name" }]}><Input /></Form.Item></Col>
            <Col xs={24} md={12}><Form.Item label="Platform name" name="platformName"><Input /></Form.Item></Col>
            <Col xs={24} md={12}><Form.Item label="Contact email" name="email"><Input /></Form.Item></Col>
            <Col xs={24} md={12}><Form.Item label="Phone" name="phone"><Input /></Form.Item></Col>
            <Col span={24}><Form.Item label="Address line 1" name={["address", "line1"]}><Input autoComplete="address-line1" /></Form.Item></Col>
            <Col span={24}><Form.Item label="Address line 2" name={["address", "line2"]}><Input autoComplete="address-line2" /></Form.Item></Col>
            <Col xs={24} md={8}><Form.Item label="City" name={["address", "city"]}><Input autoComplete="address-level2" /></Form.Item></Col>
            <Col xs={12} md={8}><Form.Item label="Province or state" name={["address", "region"]}><Input autoComplete="address-level1" /></Form.Item></Col>
            <Col xs={12} md={8}><Form.Item label="Postal code" name={["address", "postalCode"]}><Input autoComplete="postal-code" /></Form.Item></Col>
            <Col xs={24} md={12}><Form.Item label="Country" name={["address", "country"]}><Select showSearch optionFilterProp="label" options={COUNTRIES.map(([v, label]) => ({ value: v, label }))} /></Form.Item></Col>
            <Col xs={24} md={12}><Form.Item label="Website" name="website"><Input /></Form.Item></Col>
          </Row>
          {editable ? <Button type="primary" htmlType="submit" loading={saving}>Save company details</Button> : <p className="ktiny" style={{ margin: 0 }}>Only staff allowed to edit settings can change these details.</p>}
        </Form>
      )}
    </Card>
  );
}

export function SettingsPage() {
  const { reset } = useStore();
  const { message, modal } = App.useApp();
  return (
    <>
      <PageHeader title="Settings" />
      <Row gutter={[12, 12]}>
        <Col xs={24} lg={12}>
          <CompanyCard />
          <Card size="small" title="Display" style={{ marginTop: 16 }}>
            <Form layout="vertical" initialValues={{ currency: "CAD" }} onFinish={() => message.success("Saved")}>
              <Form.Item label="Display currency" name="currency" extra={`Prototype exchange rate: 1 USD = ${USD_TO_CAD} CAD.`}>
                <Select options={[{ value: "CAD", label: "CAD" }, { value: "USD", label: "USD (not yet supported)", disabled: true }]} />
              </Form.Item>
              <Button type="primary" htmlType="submit">Save</Button>
            </Form>
          </Card>
        </Col>
        <Col xs={24} lg={12}>
          <Card size="small" title="Notifications">
            <Form layout="horizontal" labelCol={{ span: 14 }} labelAlign="left" initialValues={{ email: true, sms: false, webhook: true, alerts: true }}>
              <Form.Item label="Email updates" name="email" valuePropName="checked"><Switch /></Form.Item>
              <Form.Item label="SMS alerts" name="sms" valuePropName="checked"><Switch /></Form.Item>
              <Form.Item label="Webhook events" name="webhook" valuePropName="checked"><Switch /></Form.Item>
              <Form.Item label="Delay and exception alerts" name="alerts" valuePropName="checked" style={{ marginBottom: 0 }}><Switch /></Form.Item>
            </Form>
          </Card>
          <Card size="small" title="Sample data" style={{ marginTop: 16 }}>
            <p style={{ marginTop: 0 }}>Bookings are stored in this browser until the backend is connected.</p>
            <Button danger onClick={() => modal.confirm({ title: "Reset sample data?", content: "This removes bookings made in this browser.", okText: "Reset", onOk: reset })}>Reset sample data</Button>
          </Card>
        </Col>
      </Row>
    </>
  );
}
