import React, { useState, useEffect } from 'react';
import { Save, Loader2, ShieldCheck } from 'lucide-react';
import { api } from '../../services/api';
import { useData } from '../../context/DataContext';

const GROUPS = [
  { key: 'branding', label: 'Branding' },
  { key: 'referenceData', label: 'Reference Data' },
  { key: 'applicationWorkflow', label: 'Application Workflow' },
  { key: 'jobDefaults', label: 'Job Defaults' },
  { key: 'rewards', label: 'Rewards' },
  { key: 'notifications', label: 'Notifications' },
  { key: 'integrations', label: 'Integrations' },
  { key: 'security', label: 'Security' },
  { key: 'dataManagement', label: 'Data Management' },
  { key: 'maintenance', label: 'Maintenance' }
];

export default function AdminSettings() {
  const { addToast } = useData();
  const [settings, setSettings] = useState(null);
  const [activeGroup, setActiveGroup] = useState('branding');
  const [draft, setDraft] = useState({});
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    api.adminGetSettings().then(res => {
      if (res.success) {
        setSettings(res.settings);
        setDraft(res.settings.branding || {});
      }
    }).catch(e => addToast(e.message, 'error'));
  }, []);

  const selectGroup = (key) => {
    setActiveGroup(key);
    setDraft(settings?.[key] || {});
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await api.adminSaveSettings(activeGroup, draft, `Updated ${activeGroup} settings`);
      if (res.success) {
        setSettings(res.settings);
        addToast(`${GROUPS.find(g => g.key === activeGroup)?.label} settings saved & audit logged.`, 'success');
      }
    } catch (err) {
      addToast(err.message, 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-black text-slate-900 tracking-tight">Platform Settings</h1>
        <p className="text-xs text-slate-500 mt-0.5">
          Global configuration across all 10 operational groups — every change is validated and recorded in Activity Logs
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        <div className="lg:col-span-3 bg-white rounded-2xl border border-slate-200 p-2 shadow-xs space-y-1">
          {GROUPS.map(g => (
            <button
              key={g.key}
              type="button"
              onClick={() => selectGroup(g.key)}
              className={`w-full text-left px-3 py-2 rounded-xl text-xs font-bold transition-colors cursor-pointer ${
                activeGroup === g.key ? 'bg-[#2057e6] text-white' : 'text-slate-600 hover:bg-slate-50'
              }`}
            >
              {g.label}
            </button>
          ))}
        </div>

        <form onSubmit={handleSave} className="lg:col-span-9 bg-white rounded-2xl border border-slate-200 p-6 shadow-xs space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <h2 className="text-base font-black text-slate-900">{GROUPS.find(g => g.key === activeGroup)?.label}</h2>
            <span className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-full">
              <ShieldCheck className="w-3 h-3" /> Audited Save
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
            {Object.entries(draft).map(([k, v]) => (
              <div key={k} className={Array.isArray(v) || String(v).length > 50 ? 'sm:col-span-2' : ''}>
                <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-1">
                  {k.replace(/([A-Z])/g, ' $1')}
                </label>
                {typeof v === 'boolean' ? (
                  <label className="inline-flex items-center gap-2 p-2.5 rounded-xl bg-slate-50 border border-slate-200 cursor-pointer w-full">
                    <input type="checkbox" checked={v} onChange={e => setDraft({ ...draft, [k]: e.target.checked })} className="w-4 h-4 accent-[#2057e6]" />
                    <span className="font-bold text-slate-800">{v ? 'Enabled' : 'Disabled'}</span>
                  </label>
                ) : Array.isArray(v) ? (
                  <textarea
                    rows={2}
                    value={v.join(', ')}
                    onChange={e => setDraft({ ...draft, [k]: e.target.value.split(',').map(s => s.trim()).filter(Boolean) })}
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl outline-none focus:border-[#2057e6] resize-none"
                  />
                ) : (
                  <input
                    type={typeof v === 'number' ? 'number' : 'text'}
                    value={v ?? ''}
                    onChange={e => setDraft({ ...draft, [k]: typeof v === 'number' ? Number(e.target.value) : e.target.value })}
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl outline-none focus:border-[#2057e6]"
                  />
                )}
              </div>
            ))}
          </div>

          <div className="pt-4 border-t border-slate-100 flex justify-end">
            <button type="submit" disabled={saving} className="px-5 py-2.5 bg-[#2057e6] hover:bg-[#1a44b8] text-white rounded-xl text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer">
              {saving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
              <span>Save Settings</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
