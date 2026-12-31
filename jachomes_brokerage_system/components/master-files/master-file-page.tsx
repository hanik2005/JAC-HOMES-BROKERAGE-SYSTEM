'use client';

import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
import Swal from 'sweetalert2';
import BrokerageSidebar from '@/components/brokerage-sidebar';
import PortalTopbar from '@/components/brokerage-shared/portal-topbar';
import LoginRedirect from '@/components/brokerage-shared/login-redirect';
import useInquiryController from '@/components/brokerage-shared/brokerage-scripts/use-inquiry-controller';
import { isBrokerRole } from '@/components/brokerage-shared/brokerage-scripts/types';
import { apiErrorMessage } from '@/api_func_js/common';
import { addMasterRecord } from '@/api_func_js/master-files-add';
import { deleteMasterRecord } from '@/api_func_js/master-files-delete';
import { getMasterFileData, type MasterFileChoice, type MasterFileData, type MasterFileField, type MasterFileItem, type MasterFileKey } from '@/api_func_js/master-files';
import { updateMasterRecord } from '@/api_func_js/master-files-update';
import TablePagination, { useTablePagination } from '@/components/brokerage-shared/table-pagination';

type MasterFilePageProps = { masterKey: MasterFileKey };
type EditorState = { record: MasterFileItem | null; values: Record<string, unknown> } | null;

const fieldOptions = (field: MasterFileField, data: MasterFileData) => {
  if (field.choices) return field.choices;
  if (field.options) return (data.options[field.options] || []).map((option) => ({ value: String(option.id), label: option.label }));
  return [] as MasterFileChoice[];
};

const toBoolean = (value: unknown) => value === true || value === 1 || ['1', 't', 'true', 'yes'].includes(String(value).toLowerCase());

const displayValue = (value: unknown, key: string) => {
  if (value === null || value === undefined || value === '') return '—';
  if (typeof value === 'boolean' || value === 't' || value === 'f') return toBoolean(value) ? 'Yes' : 'No';
  if (key === 'list_price' && Number.isFinite(Number(value))) {
    return new Intl.NumberFormat('en-PH', { style: 'currency', currency: 'PHP', maximumFractionDigits: 0 }).format(Number(value));
  }
  return String(value);
};

export default function MasterFilePage({ masterKey }: MasterFilePageProps) {
  const page = useInquiryController();
  const [data, setData] = useState<MasterFileData | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');
  const [search, setSearch] = useState('');
  const [editor, setEditor] = useState<EditorState>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      setData(await getMasterFileData(masterKey));
      setMessage('');
    } catch (error) {
      setMessage(apiErrorMessage(error, 'Could not load this master file.'));
    } finally {
      setLoading(false);
    }
  }, [masterKey]);

  useEffect(() => {
    if (!page.user || !isBrokerRole(page.user.role)) return;
    let active = true;
    getMasterFileData(masterKey)
      .then((result) => {
        if (!active) return;
        setData(result);
        setMessage('');
      })
      .catch((error) => {
        if (active) setMessage(apiErrorMessage(error, 'Could not load this master file.'));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => { active = false; };
  }, [page.user, masterKey]);

  const records = useMemo(() => {
    if (!data) return [];
    const needle = search.trim().toLowerCase();
    if (!needle) return data.records;
    return data.records.filter((record) => JSON.stringify(record).toLowerCase().includes(needle));
  }, [data, search]);
  const { page: currentPage, pageCount, pageItems, pageSize, setPage } = useTablePagination(records);

  const openNew = () => {
    if (!data) return;
    const values: Record<string, unknown> = {};
    for (const [key, field] of Object.entries(data.master.fields)) {
      if (field.type === 'checkbox') values[key] = field.default ?? false;
      else if (field.type === 'select' && field.choices?.length) values[key] = field.choices[0].value;
      else values[key] = '';
    }
    setEditor({ record: null, values });
  };

  const openEdit = (record: MasterFileItem) => {
    if (!data) return;
    const values: Record<string, unknown> = {};
    for (const [key, field] of Object.entries(data.master.fields)) {
      values[key] = field.type === 'checkbox' ? toBoolean(record[key]) : record[key] ?? '';
    }
    setEditor({ record, values });
  };

  const save = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!editor) return;
    setSaving(true);
    try {
      if (editor.record) await updateMasterRecord(masterKey, editor.record.id, editor.values);
      else await addMasterRecord(masterKey, editor.values);
      setEditor(null);
      await loadData();
      await Swal.fire({ icon: 'success', title: editor.record ? 'Master record updated' : 'Master record added', confirmButtonColor: '#557d1b' });
    } catch (error) {
      await Swal.fire({ icon: 'error', title: 'Could not save record', text: apiErrorMessage(error, 'Check the fields and try again.'), confirmButtonColor: '#557d1b' });
    } finally {
      setSaving(false);
    }
  };

  const remove = async (record: MasterFileItem) => {
    if (!data) return;
    const action = data.master.deactivateInsteadOfDelete ? 'deactivate' : 'delete';
    const result = await Swal.fire({
      title: action === 'deactivate' ? 'Deactivate this record?' : 'Delete this record?',
      text: action === 'deactivate'
        ? 'The record will remain in brokerage history and will no longer be offered for new assignments.'
        : 'This record can only be deleted when no other brokerage record depends on it.',
      icon: 'warning',
      showCancelButton: true,
      confirmButtonText: action === 'deactivate' ? 'Deactivate' : 'Delete',
      cancelButtonText: 'Cancel',
      confirmButtonColor: '#a84d42',
    });
    if (!result.isConfirmed) return;
    try {
      const response = await deleteMasterRecord(masterKey, record.id);
      await loadData();
      await Swal.fire({ icon: 'success', title: response.action === 'deactivated' ? 'Record deactivated' : 'Record deleted', confirmButtonColor: '#557d1b' });
    } catch (error) {
      await Swal.fire({ icon: 'error', title: 'Could not remove record', text: apiErrorMessage(error, 'Refresh and try again.'), confirmButtonColor: '#557d1b' });
    }
  };

  if (!page.sessionReady) return <main className="workspace-loading"><span className="loading-spinner" />Checking staff sign-in...</main>;
  if (!page.user) return <LoginRedirect />;
  if (!isBrokerRole(page.user.role)) return <main className="workspace-access-denied" role="alert">Master Files are available to Broker and Administrator accounts only.</main>;

  return (
    <main className="workspace-app">
      <BrokerageSidebar activeView={`master-files:${masterKey}`} user={page.user} onSignOut={() => void page.handleSignOut()} />
      <div className="workspace-main">
        <PortalTopbar user={page.user} title={data?.master.label || 'Master Files'} />
        <div className="workspace-content master-files-content">
          <section className="workspace-heading">
            <div>
              <span className="workspace-eyebrow">BROKERAGE MASTER DATA</span>
              <h1>{data?.master.label || 'Master Files'}</h1>
              <p>{data?.master.description || 'Manage the records used throughout the brokerage system.'}</p>
            </div>
            <div className="workspace-heading-actions">
              <button className="workspace-primary-button" type="button" onClick={openNew} disabled={!data}>+ Add record</button>
              <button className="workspace-refresh-button" type="button" onClick={() => void loadData()} disabled={loading}><span aria-hidden="true">↻</span> {loading ? 'Refreshing' : 'Refresh'}</button>
            </div>
          </section>
          {message && <div className="workspace-error-banner" role="alert">{message}</div>}
          <section className="master-file-panel">
            <div className="master-file-toolbar">
              <div><span className="workspace-eyebrow">RECORDS</span><h2>{data?.master.label || 'Master records'}</h2><p>{records.length} matching · {data?.records.length || 0} total</p></div>
              <label className="master-file-search"><span>Search records</span><input value={search} onChange={(event) => { setPage(1); setSearch(event.target.value); }} placeholder="Search by name, code, or status" /></label>
            </div>
            <div className="master-file-table-scroll">
              <table className="master-file-table">
                <thead><tr>{data?.master.columns.map((column) => <th key={column.key}>{column.label}</th>)}<th className="master-file-actions-heading">ACTIONS</th></tr></thead>
                <tbody>
                  {pageItems.map((record) => (
                    <tr key={record.id}>
                      {data?.master.columns.map((column) => <td key={column.key}>{displayValue(record[column.key], column.key)}</td>)}
                      <td className="master-file-row-actions"><button type="button" className="workspace-secondary-button" onClick={() => openEdit(record)}>Edit</button><button type="button" className="master-file-delete-button" onClick={() => void remove(record)}>{data?.master.deactivateInsteadOfDelete ? 'Deactivate' : 'Delete'}</button></td>
                    </tr>
                  ))}
                  {!records.length && <tr><td colSpan={(data?.master.columns.length || 0) + 1}><div className="master-file-empty"><b>{loading ? 'Loading records...' : 'No records found'}</b><span>{search ? 'Try a different search.' : 'Add the first record to this master file.'}</span></div></td></tr>}
                </tbody>
              </table>
            </div>
            <TablePagination itemCount={records.length} page={currentPage} pageCount={pageCount} pageSize={pageSize} onPageChange={setPage} />
          </section>
          <footer className="workspace-footer"><span>JAC Homes Realty · Brokerage system</span><span>Broker and Administrator access</span></footer>
        </div>
      </div>
      {editor && data && (
        <div className="master-file-dialog-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget && !saving) setEditor(null); }}>
          <section className="master-file-dialog" role="dialog" aria-modal="true" aria-labelledby="master-file-dialog-title">
            <header className="master-file-dialog-header"><div><span className="workspace-eyebrow">{editor.record ? 'UPDATE MASTER RECORD' : 'NEW MASTER RECORD'}</span><h2 id="master-file-dialog-title">{editor.record ? 'Edit' : 'Add'} {data.master.label.replace(/s$/, '')}</h2></div><button type="button" className="workspace-icon-button" aria-label="Close" onClick={() => setEditor(null)} disabled={saving}>×</button></header>
            <form onSubmit={(event) => void save(event)}>
              <div className="master-file-form-grid">
                {Object.entries(data.master.fields).map(([name, field]) => {
                  const value = editor.values[name];
                  const options = fieldOptions(field, data);
                  const required = Boolean(field.required && (!editor.record || field.type !== 'password'));
                  if (field.type === 'checkbox') return <label className="master-file-checkbox" key={name}><input type="checkbox" checked={Boolean(value)} onChange={(event) => setEditor((current) => current ? { ...current, values: { ...current.values, [name]: event.target.checked } } : null)} /><span>{field.label}</span></label>;
                  return (
                    <label className={`master-file-field ${field.type === 'textarea' ? 'master-file-field-wide' : ''}`} key={name}>
                      <span>{field.label}{required ? ' *' : ''}</span>
                      {field.type === 'textarea' ? <textarea value={String(value ?? '')} maxLength={field.max} required={required} onChange={(event) => setEditor((current) => current ? { ...current, values: { ...current.values, [name]: event.target.value } } : null)} />
                        : field.type === 'select' ? <select value={String(value ?? '')} required={required} onChange={(event) => setEditor((current) => current ? { ...current, values: { ...current.values, [name]: event.target.value } } : null)}><option value="">Choose {field.label.toLowerCase()}</option>{options.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}</select>
                          : <input type={field.type} value={String(value ?? '')} required={required} maxLength={field.type === 'number' ? undefined : field.max} min={field.type === 'number' ? field.min : undefined} max={field.type === 'number' ? field.max : undefined} step={field.type === 'number' ? field.step : undefined} onChange={(event) => setEditor((current) => current ? { ...current, values: { ...current.values, [name]: event.target.value } } : null)} placeholder={field.type === 'password' && editor.record ? 'Leave blank to keep the current password' : undefined} />}
                    </label>
                  );
                })}
              </div>
              <footer className="master-file-dialog-actions"><button type="button" className="workspace-secondary-button" onClick={() => setEditor(null)} disabled={saving}>Cancel</button><button type="submit" className="workspace-primary-button" disabled={saving}>{saving ? 'Saving...' : editor.record ? 'Save changes' : 'Add record'}</button></footer>
            </form>
          </section>
        </div>
      )}
    </main>
  );
}
