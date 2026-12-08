import { useState } from 'react';
import {
  Send,
  Check,
  X,
  FileSpreadsheet,
  FileCheck2,
  Loader2,
  Trash2,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import type { PriorityLevel } from '../types';
import { getTodayIso } from '../utils/defaults';
import aiAvatarImg from '../assets/images/ai_manager_avatar_1796714660053.jpg';
import {
  buildActivitiesSheet,
  buildAdsSheet,
  buildCalendarSheet,
  buildLeadsSheet,
  buildSocialSheet,
  exportMultiSheetExcel,
  exportSingleSheetExcel,
} from '../utils/exportExcel';

interface ProposedAction {
  actionType: string;
  requiresConfirmation: boolean;
  confirmationLabel: string;
  targetId?: string;
  payloadJson: string;
  status?: 'pending' | 'executed' | 'dismissed';
}

interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  proposedActions?: ProposedAction[];
  suggestedFollowUps?: string[];
}

const QUICK_PROMPTS = [
  'Aaj ka full day report banao.',
  'Mere pending tasks dikhao.',
  'Meta ads ka performance analyze karo.',
  'Is month kitna budget spend hua?',
  'Kal ka work plan bana do.',
  'XUV 3XO ke liye 5 naye content ideas do.',
  'આજનો ફુલ ડે રિપોર્ટ બનાવો અને બાકી કાર્યો બતાવો.',
  'Aaj ke completed aur pending work ki Excel sheet banao.',
];

export function AiAssistantView() {
  const {
    t,
    language,
    profile,
    config,
    activities,
    socialPosts,
    adCampaigns,
    calendarItems,
    leads,
    addActivity,
    updateActivity,
    deleteActivity,
    addCalendarItem,
    addLead,
    setActiveNav,
    getIdToken,
  } = useApp();

  const today = getTodayIso();
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'welcome',
      role: 'assistant',
      text:
        language === 'gu'
          ? 'નમસ્તે! હું તમારો MY AI DIGITAL MANAGER છું. તમે ગુજરાતી, હિન્દી અથવા અંગ્રેજીમાં તમારા દૈનિક કાર્યો, જાહેરાત બજેટ, લીડ્સ, કન્ટેન્ટ પ્લાન અને EOD રિપોર્ટ વિશે પૂછી શકો છો.'
          : language === 'hi'
          ? 'नमस्ते! मैं आपका MY AI DIGITAL MANAGER हूँ। आप हिंदी, गुजराती या अंग्रेजी में अपने दैनिक कार्य, विज्ञापन बजट, लीड्स, कंटेंट प्लान और EOD रिपोर्ट के बारे में पूछ सकते हैं।'
          : 'Hello! I am MY AI DIGITAL MANAGER. Ask me in Gujarati, Hindi, or English to analyze campaigns, summarize your day, create tasks, or export Excel reports from your live records.',
      suggestedFollowUps: QUICK_PROMPTS.slice(0, 3),
    },
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);

  async function sendPrompt(textToSend: string) {
    const trimmed = textToSend.trim();
    if (!trimmed || loading) return;

    const userMsg: ChatMessage = {
      id: `u_${Date.now()}`,
      role: 'user',
      text: trimmed,
    };

    setMessages((prev) => [...prev, userMsg]);
    setInput('');
    setLoading(true);

    try {
      const token = await getIdToken();
      const contextSnapshot = {
        todayDate: today,
        dealershipName: profile?.dealershipName || 'Mahindra Dealership',
        managerName: profile?.displayName || 'Manager',
        departments: config.departments,
        vehicleModels: config.vehicleModels.map((v) => v.name),
        activities: activities.slice(0, 60).map((a) => ({
          id: a.id,
          date: a.activityDate,
          name: a.activityName,
          department: a.department,
          model: a.vehicleModel,
          category: a.category,
          status: a.status,
          priority: a.priority,
          remarks: a.remarks,
        })),
        socialPosts: socialPosts.slice(0, 40).map((s) => ({
          id: s.id,
          date: s.date,
          platform: s.platform,
          model: s.vehicleModel,
          type: s.contentType,
          status: s.status,
          reach: s.reach,
          engagement: s.engagement,
          views: s.views,
        })),
        adCampaigns: adCampaigns.slice(0, 30).map((c) => ({
          id: c.id,
          name: c.campaignName,
          platform: c.platform,
          model: c.vehicleModel,
          totalBudget: c.totalBudget,
          amountSpent: c.amountSpent,
          remainingBudget: Math.max(0, c.totalBudget - c.amountSpent),
          leads: c.leads,
          whatsappEnquiries: c.whatsappEnquiries,
          cpl: c.leads > 0 ? Math.round(c.amountSpent / c.leads) : 0,
          status: c.status,
        })),
        calendarItems: calendarItems.slice(0, 40).map((c) => ({
          id: c.id,
          date: c.date,
          category: c.category,
          model: c.vehicleModel,
          topic: c.topic,
          platform: c.platform,
          status: c.status,
        })),
        leads: leads.slice(0, 50).map((l) => ({
          id: l.id,
          date: l.enquiryDate,
          customer: l.customerName,
          model: l.vehicleModel,
          source: l.leadSource,
          executive: l.executiveName,
          status: l.status,
          followUpDate: l.followUpDate,
        })),
      };

      const resp = await fetch('/api/ai/assistant', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          message: trimmed,
          language,
          history: messages.slice(-8).map((m) => ({ role: m.role, text: m.text })),
          contextSnapshot,
        }),
      });

      if (!resp.ok) {
        const err = await resp.json().catch(() => ({}));
        throw new Error(err.error || 'AI service returned an error.');
      }

      const data = (await resp.json()) as {
        reply?: string;
        proposedActions?: ProposedAction[];
        suggestedFollowUps?: string[];
      };

      const assistantMsg: ChatMessage = {
        id: `a_${Date.now()}`,
        role: 'assistant',
        text: data.reply || 'Done.',
        proposedActions: (data.proposedActions || []).map((act) => ({
          ...act,
          status: 'pending',
        })),
        suggestedFollowUps: data.suggestedFollowUps || [],
      };
      setMessages((prev) => [...prev, assistantMsg]);
    } catch (err) {
      setMessages((prev) => [
        ...prev,
        {
          id: `err_${Date.now()}`,
          role: 'assistant',
          text: err instanceof Error ? err.message : 'Unable to contact AI assistant.',
        },
      ]);
    } finally {
      setLoading(false);
    }
  }

  async function executeAction(msgId: string, actionIdx: number, action: ProposedAction) {
    let payload: Record<string, unknown> = {};
    try {
      payload = JSON.parse(action.payloadJson || '{}');
    } catch {
      payload = {};
    }

    if (action.actionType === 'create_activity') {
      await addActivity({
        activityDate: String(payload.activityDate || today),
        activityName: String(payload.activityName || 'AI Planned Task'),
        department: String(payload.department || config.departments[0] || 'PV'),
        vehicleModel: String(payload.vehicleModel || ''),
        category: String(payload.category || config.activityCategories[0] || 'Other'),
        description: String(payload.description || ''),
        assignedPerson: String(payload.assignedPerson || profile?.displayName || ''),
        startTime: String(payload.startTime || '10:00'),
        endTime: String(payload.endTime || '11:00'),
        status: String(payload.status || 'Pending'),
        priority: (['Low', 'Medium', 'High', 'Urgent'].includes(String(payload.priority))
          ? payload.priority
          : 'Medium') as PriorityLevel,
        remarks: String(payload.remarks || ''),
        attachmentName: '',
        attachmentUrl: '',
        isDemo: false,
      });
    } else if (action.actionType === 'update_activity' && action.targetId) {
      await updateActivity(action.targetId, {
        status: payload.status ? String(payload.status) : undefined,
        remarks: payload.remarks ? String(payload.remarks) : undefined,
        activityDate: payload.activityDate ? String(payload.activityDate) : undefined,
      });
    } else if (action.actionType === 'delete_activity' && action.targetId) {
      await deleteActivity(action.targetId);
    } else if (action.actionType === 'create_content_item') {
      await addCalendarItem({
        date: String(payload.date || today),
        category: String(payload.category || 'PV'),
        vehicleModel: String(payload.vehicleModel || ''),
        topic: String(payload.topic || 'New Content Idea'),
        creativeType: String(payload.creativeType || 'Reel'),
        caption: String(payload.caption || ''),
        platform: String(payload.platform || config.platforms[0] || 'Instagram'),
        status: String(payload.status || 'Idea'),
        publishingTime: String(payload.publishingTime || '11:00'),
        remarks: String(payload.remarks || ''),
        isDemo: false,
      });
    } else if (action.actionType === 'create_lead') {
      await addLead({
        enquiryDate: String(payload.enquiryDate || today),
        customerName: String(payload.customerName || 'Customer'),
        contactNumber: String(payload.contactNumber || '0000000000'),
        vehicleModel: String(payload.vehicleModel || ''),
        leadSource: String(payload.leadSource || 'Meta Ads'),
        campaignName: String(payload.campaignName || ''),
        location: String(payload.location || ''),
        executiveName: String(payload.executiveName || ''),
        status: String(payload.status || 'New'),
        followUpDate: String(payload.followUpDate || today),
        remarks: String(payload.remarks || ''),
        isDemo: false,
      });
    } else if (action.actionType === 'open_eod_report') {
      setActiveNav('eod');
    } else if (action.actionType === 'export_excel') {
      const mod = String(payload.module || 'activities');
      const dealership = profile?.dealershipName || 'Mahindra Dealership';
      if (mod === 'all') {
        await exportMultiSheetExcel(
          [
            buildActivitiesSheet(activities),
            buildSocialSheet(socialPosts),
            buildAdsSheet(adCampaigns),
            buildCalendarSheet(calendarItems),
            buildLeadsSheet(leads),
          ],
          `AI_Complete_Report_${today}.xlsx`,
          dealership
        );
      } else if (mod === 'ads') {
        await exportSingleSheetExcel(buildAdsSheet(adCampaigns), `AI_Ads_${today}.xlsx`, dealership);
      } else if (mod === 'leads') {
        await exportSingleSheetExcel(buildLeadsSheet(leads), `AI_Leads_${today}.xlsx`, dealership);
      } else if (mod === 'social') {
        await exportSingleSheetExcel(buildSocialSheet(socialPosts), `AI_Social_${today}.xlsx`, dealership);
      } else if (mod === 'calendar') {
        await exportSingleSheetExcel(buildCalendarSheet(calendarItems), `AI_Calendar_${today}.xlsx`, dealership);
      } else {
        await exportSingleSheetExcel(
          buildActivitiesSheet(activities),
          `AI_Activities_${today}.xlsx`,
          dealership
        );
      }
    }

    setMessages((prev) =>
      prev.map((m) => {
        if (m.id !== msgId || !m.proposedActions) return m;
        const updated = [...m.proposedActions];
        updated[actionIdx] = { ...updated[actionIdx], status: 'executed' };
        return { ...m, proposedActions: updated };
      })
    );
  }

  function dismissAction(msgId: string, actionIdx: number) {
    setMessages((prev) =>
      prev.map((m) => {
        if (m.id !== msgId || !m.proposedActions) return m;
        const updated = [...m.proposedActions];
        updated[actionIdx] = { ...updated[actionIdx], status: 'dismissed' };
        return { ...m, proposedActions: updated };
      })
    );
  }

  return (
    <div className="max-w-5xl mx-auto flex flex-col h-[calc(100vh-130px)] bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
      {/* Header */}
      <div className="px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <img
            src={aiAvatarImg}
            alt="My AI Digital Manager"
            referrerPolicy="no-referrer"
            className="w-10 h-10 rounded-lg object-cover border border-slate-200 dark:border-slate-700 shrink-0"
          />
          <div className="min-w-0">
            <h2 className="text-sm font-bold text-slate-900 dark:text-white truncate">
              {t.ai.title}
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 truncate">{t.ai.subtitle}</p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => setMessages((m) => m.slice(0, 1))}
          className="p-2 rounded-lg text-slate-400 hover:text-red-600 hover:bg-slate-100 dark:hover:bg-slate-800"
          title="Clear chat"
        >
          <Trash2 className="w-4 h-4" />
        </button>
      </div>

      {/* Quick Prompts */}
      <div className="px-5 py-2.5 border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/40 flex items-center gap-2 overflow-x-auto">
        {QUICK_PROMPTS.map((q) => (
          <button
            key={q}
            type="button"
            onClick={() => sendPrompt(q)}
            className="px-3 py-1 rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs text-slate-700 dark:text-slate-200 hover:border-red-400 whitespace-nowrap shrink-0"
          >
            {q}
          </button>
        ))}
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto p-5 space-y-4">
        {messages.map((msg) => (
          <div
            key={msg.id}
            className={`flex flex-col ${msg.role === 'user' ? 'items-end' : 'items-start'}`}
          >
            <div
              className={`max-w-3xl rounded-xl px-4 py-3 text-sm whitespace-pre-wrap leading-relaxed ${
                msg.role === 'user'
                  ? 'bg-red-600 text-white'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-900 dark:text-slate-100 border border-slate-200 dark:border-slate-700'
              }`}
            >
              {msg.text}
            </div>

            {msg.proposedActions && msg.proposedActions.length > 0 && (
              <div className="mt-2 space-y-2 w-full max-w-2xl">
                {msg.proposedActions.map((act, idx) => (
                  <div
                    key={idx}
                    className="p-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div className="text-xs space-y-0.5 min-w-0">
                      <div className="font-semibold text-slate-900 dark:text-white">
                        {act.confirmationLabel}
                      </div>
                      <div className="text-[11px] font-mono text-slate-500 truncate">
                        {act.actionType} {act.targetId ? `(${act.targetId})` : ''}
                      </div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      {act.status === 'executed' ? (
                        <span className="text-xs font-semibold text-emerald-600 inline-flex items-center gap-1">
                          <Check className="w-4 h-4" />
                          {t.ai.actionExecuted}
                        </span>
                      ) : act.status === 'dismissed' ? (
                        <span className="text-xs text-slate-400">Dismissed</span>
                      ) : (
                        <>
                          <button
                            type="button"
                            onClick={() => executeAction(msg.id, idx, act)}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-red-600 hover:bg-red-700 text-white text-xs font-semibold whitespace-nowrap"
                          >
                            {act.actionType === 'export_excel' ? (
                              <FileSpreadsheet className="w-3.5 h-3.5" />
                            ) : act.actionType === 'open_eod_report' ? (
                              <FileCheck2 className="w-3.5 h-3.5" />
                            ) : (
                              <Check className="w-3.5 h-3.5" />
                            )}
                            <span>{t.ai.confirmAction}</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => dismissAction(msg.id, idx)}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs"
                          >
                            <X className="w-3.5 h-3.5" />
                            <span>{t.ai.rejectAction}</span>
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}

            {msg.suggestedFollowUps && msg.suggestedFollowUps.length > 0 && (
              <div className="mt-2 flex flex-wrap gap-1.5">
                {msg.suggestedFollowUps.map((sug) => (
                  <button
                    key={sug}
                    type="button"
                    onClick={() => sendPrompt(sug)}
                    className="px-2.5 py-1 rounded-md border border-slate-200 dark:border-slate-700 text-[11px] text-slate-600 dark:text-slate-300 hover:border-red-400"
                  >
                    {sug}
                  </button>
                ))}
              </div>
            )}
          </div>
        ))}

        {loading && (
          <div className="inline-flex items-center gap-2 text-xs text-slate-500">
            <Loader2 className="w-4 h-4 animate-spin text-red-600" />
            <span>Analyzing workspace records...</span>
          </div>
        )}
      </div>

      {/* Input */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          sendPrompt(input);
        }}
        className="p-4 border-t border-slate-200 dark:border-slate-800 flex items-center gap-2 bg-white dark:bg-slate-900"
      >
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder={t.ai.placeholder}
          className="flex-1 px-4 py-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm"
        />
        <button
          type="submit"
          disabled={loading || !input.trim()}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-red-600 hover:bg-red-700 disabled:opacity-50 text-white text-sm font-semibold whitespace-nowrap"
        >
          <Send className="w-4 h-4" />
          <span>{t.ai.send}</span>
        </button>
      </form>
    </div>
  );
}
